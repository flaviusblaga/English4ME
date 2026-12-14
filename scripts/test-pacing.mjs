// Unit tests for js/pacing.js (pure functions, no DOM). Run: node scripts/test-pacing.mjs
import {
  NEW_PER_DAY, passMark, isPass, canStartLesson, registerLessonStart, newLessonsLeftToday,
  scheduleAfterAttempt, isReviewDue, reviewDueOf, dueReviews, addDays,
} from "../js/pacing.js";

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) pass++;
  else { fail++; console.log("FAIL:", name); }
}

const D = "2027-01-10";

// Pass mark
check("pass mark 50 → 40", passMark(50) === 40);
check("39/50 fails", !isPass(39, 50));
check("40/50 passes", isPass(40, 50));

// Daily cap
const b = { completed: {} };
check("cap is 2", NEW_PER_DAY === 2);
check("first new lesson allowed", canStartLesson(b, "a", { today: D }));
registerLessonStart(b, "a", { today: D });
registerLessonStart(b, "a", { today: D });
check("same lesson counted once", newLessonsLeftToday(b, D) === 1);
registerLessonStart(b, "b", { today: D });
check("third new lesson blocked", !canStartLesson(b, "c", { today: D }));
check("lesson started today stays open", canStartLesson(b, "a", { today: D }));
check("resumed lesson allowed", canStartLesson(b, "c", { today: D, hasResume: true }));
b.completed.z = { bestScore: 45 };
check("completed lesson always allowed", canStartLesson(b, "z", { today: D }));
check("cap resets next day", canStartLesson(b, "c", { today: addDays(D, 1) }));
check("left today resets", newLessonsLeftToday(b, addDays(D, 1)) === 2);

// Scheduling
let r = scheduleAfterAttempt(undefined, 30, 50, D);
check("fail new → not completed", r.outcome === "failed-new" && r.schedule === null);
r = scheduleAfterAttempt(undefined, 42, 50, D);
check("pass new → review in 3 days", r.outcome === "passed-new" && r.schedule.reviewDue === "2027-01-13" && r.schedule.reviewStage === 0);

let rec = { bestScore: 42, ...r.schedule };
check("not due on day 2", !isReviewDue(rec, "2027-01-12"));
check("due on day 3", isReviewDue(rec, "2027-01-13"));
r = scheduleAfterAttempt(rec, 45, 50, "2027-01-12");
check("early replay is just a replay", r.outcome === "replay");

r = scheduleAfterAttempt(rec, 20, 50, "2027-01-13");
check("failed review → tomorrow, same stage", r.outcome === "review-failed" && r.schedule.reviewDue === "2027-01-14" && r.schedule.reviewStage === 0);

r = scheduleAfterAttempt(rec, 45, 50, "2027-01-13");
check("review 1 passed → 7 days", r.schedule.reviewStage === 1 && r.schedule.reviewDue === "2027-01-20");
rec = { ...rec, ...r.schedule };
r = scheduleAfterAttempt(rec, 45, 50, "2027-01-20");
check("review 2 passed → 30 days", r.schedule.reviewStage === 2 && r.schedule.reviewDue === "2027-02-19");
rec = { ...rec, ...r.schedule };
r = scheduleAfterAttempt(rec, 45, 50, "2027-02-19");
check("review 3 passed → mastered", r.mastered === true && r.schedule.mastered === true && r.schedule.reviewDue === null);
rec = { ...rec, ...r.schedule };
check("mastered never due", !isReviewDue(rec, "2030-01-01"));

// Legacy records (completed before pacing): first review 3 days after last completion
const legacy = { bestScore: 30, lastCompletedAt: "2027-01-01T10:00:00" };
check("legacy due date", reviewDueOf(legacy) === "2027-01-04");
check("legacy record due later", isReviewDue(legacy, D));
const lessons = [{ id: "x" }, { id: "y" }];
check("dueReviews lists legacy", dueReviews({ completed: { x: legacy } }, lessons, D).map((l) => l.id).join() === "x");

console.log(`pacing: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
