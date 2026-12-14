// Pacing: turns "finish everything in a weekend" into a school year of steady
// practice. Three rules, all pure functions over a lesson bucket (no DOM):
//
// 1. A daily cap on NEW lessons (NEW_PER_DAY). Replaying or reviewing a lesson
//    is always allowed; a lesson already started today stays open.
// 2. A pass mark (PASS_RATIO): a lesson only counts as done at 80% or more.
//    Below that it stays open, to be tried again.
// 3. Spaced review of passed lessons: due again after 3 days, then 7, then 30.
//    Passing the third review makes the lesson "mastered".
//
// Existing records are never revoked: a lesson completed before pacing existed
// stays completed (it was paid for) and simply gets its first review scheduled.

export const NEW_PER_DAY = 2;
export const PASS_RATIO = 0.8;
export const REVIEW_DAYS = [3, 7, 30];

export function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function addDays(dateKey, days) {
  const d = new Date(dateKey + "T00:00:00");
  d.setDate(d.getDate() + days);
  return todayKey(d);
}

export function passMark(total) {
  return Math.ceil(total * PASS_RATIO);
}

export function isPass(score, total) {
  return total > 0 && score >= passMark(total);
}

// Today's list of new lessons started. Resets itself on a new day.
function pacingToday(bucket, today) {
  if (!bucket.pacing || bucket.pacing.day !== today) bucket.pacing = { day: today, newStarted: [] };
  return bucket.pacing;
}

export function newLessonsLeftToday(bucket, today = todayKey()) {
  return Math.max(0, NEW_PER_DAY - pacingToday(bucket, today).newStarted.length);
}

// Can this lesson be opened right now? `hasResume` = a saved half-way point.
export function canStartLesson(bucket, lessonId, { hasResume = false, today = todayKey() } = {}) {
  if (bucket.completed && bucket.completed[lessonId]) return true;
  if (hasResume) return true;
  const p = pacingToday(bucket, today);
  if (p.newStarted.includes(lessonId)) return true;
  return p.newStarted.length < NEW_PER_DAY;
}

// Call when a lesson is opened; counts it against today's cap if it is new.
export function registerLessonStart(bucket, lessonId, { hasResume = false, today = todayKey() } = {}) {
  if (bucket.completed && bucket.completed[lessonId]) return;
  if (hasResume) return;
  const p = pacingToday(bucket, today);
  if (!p.newStarted.includes(lessonId)) p.newStarted.push(lessonId);
}

// The review date of a completed record; old records get one 3 days after
// they were last completed.
export function reviewDueOf(record) {
  if (!record) return null;
  if (record.mastered) return null;
  if (record.reviewDue) return record.reviewDue;
  const last = record.lastCompletedAt ? todayKey(new Date(record.lastCompletedAt)) : todayKey();
  return addDays(last, REVIEW_DAYS[0]);
}

export function isReviewDue(record, today = todayKey()) {
  const due = reviewDueOf(record);
  return !!due && due <= today;
}

// Applies the pacing rules to a finished lesson attempt. `record` is the
// existing completed record (or undefined). Returns what happened, so the
// caller can show the right screen and reward:
//   { outcome: "passed-new" | "failed-new" | "review-passed" | "review-failed" | "replay", passed, mastered }
// and the fields the caller should merge into the record (`schedule`).
export function scheduleAfterAttempt(record, score, total, today = todayKey()) {
  const passed = isPass(score, total);
  if (!record) {
    if (!passed) return { outcome: "failed-new", passed, schedule: null };
    return { outcome: "passed-new", passed, schedule: { reviewStage: 0, reviewDue: addDays(today, REVIEW_DAYS[0]), mastered: false } };
  }
  if (record.mastered || !isReviewDue(record, today)) {
    return { outcome: "replay", passed, schedule: {} };
  }
  const stage = record.reviewStage || 0;
  if (!passed) {
    return { outcome: "review-failed", passed, schedule: { reviewStage: stage, reviewDue: addDays(today, 1), mastered: false } };
  }
  const next = stage + 1;
  if (next >= REVIEW_DAYS.length) {
    return { outcome: "review-passed", passed, mastered: true, schedule: { reviewStage: next, reviewDue: null, mastered: true } };
  }
  return { outcome: "review-passed", passed, schedule: { reviewStage: next, reviewDue: addDays(today, REVIEW_DAYS[next]), mastered: false } };
}

// Lessons whose review is due today, in menu order.
export function dueReviews(bucket, lessons, today = todayKey()) {
  const completed = (bucket && bucket.completed) || {};
  return lessons.filter((l) => isReviewDue(completed[l.id], today));
}

export function countMastered(bucket) {
  const completed = (bucket && bucket.completed) || {};
  return Object.values(completed).filter((r) => r && r.mastered).length;
}
