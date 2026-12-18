// School-year checks: every written unit is well-formed and the week calendar
// counts from the start date. Run: node --no-warnings scripts/test-school.mjs
import { G3_UNITS } from "../js/school-g3.js";
import { G5_UNITS } from "../js/school-g5.js";
import { GCP_UNITS } from "../js/school-gcp.js";
import { G1_UNITS } from "../js/school-g1.js";
import { G2_UNITS } from "../js/school-g2.js";
import { G4_UNITS } from "../js/school-g4.js";
import { G6_UNITS } from "../js/school-g6.js";
import { G7_UNITS } from "../js/school-g7.js";
import { G8_UNITS } from "../js/school-g8.js";
import { G9_UNITS } from "../js/school-g9.js";
import { G10_UNITS } from "../js/school-g10.js";
import { G11_UNITS } from "../js/school-g11.js";
import { G12_UNITS } from "../js/school-g12.js";
import {
  currentWeek, ensureSchoolGrade, schoolCategories, getSchoolLesson, UNITS_PER_YEAR, gradeHasContent, gradesWithContent,
} from "../js/school.js";

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log("FAIL:", msg); } };

const GRADES = { gcp: GCP_UNITS, g1: G1_UNITS, g2: G2_UNITS, g3: G3_UNITS, g4: G4_UNITS, g5: G5_UNITS, g6: G6_UNITS, g7: G7_UNITS, g8: G8_UNITS, g9: G9_UNITS, g10: G10_UNITS, g11: G11_UNITS, g12: G12_UNITS };
for (const [tier, units] of Object.entries(GRADES)) {
  ok(gradesWithContent().includes(tier.slice(1)), `${tier} registered`);
  if (gradeHasContent(tier.slice(1))) ok(units.length === UNITS_PER_YEAR, `${tier} offered only with all ${UNITS_PER_YEAR} units`);
  const nums = units.map((u) => u.n);
  ok(nums.every((n, i) => n === i + 1), `${tier} units numbered 1..N without gaps`);
  ok(units.length <= UNITS_PER_YEAR, `${tier} at most ${UNITS_PER_YEAR} units`);
  const emojis = new Map();
  const words = new Set();
  for (const u of units) {
    if (u.review) {
      ok(u.review.every((r) => r < u.n && nums.includes(r)), `${tier} unit ${u.n} reviews earlier units`);
      continue;
    }
    ok(u.words && u.words.length >= 8, `${tier} unit ${u.n} has at least 8 words`);
    ok(u.sentences && u.sentences.length >= 8, `${tier} unit ${u.n} has at least 8 sentences`);
    for (const w of u.words) {
      ok(w.en && w.ro && w.emoji && w.example, `${tier} ${u.n} word complete: ${w.en}`);
      ok(!emojis.has(w.emoji), `${tier} picture ${w.emoji} used once (${w.en} / ${emojis.get(w.emoji)})`);
      emojis.set(w.emoji, w.en);
      ok(!words.has(w.en), `${tier} word taught once: ${w.en}`);
      words.add(w.en);
      ok(!/[şţŞŢ]/.test(w.ro), `${tier} comma-below diacritics: ${w.ro}`);
    }
    for (const s of u.sentences) {
      ok(s.blankSentence.includes("____"), `${tier} ${u.n} has a gap: ${s.en}`);
      ok(s.blankSentence.replace("____", s.blankWord) === s.en, `${tier} ${u.n} gap fills to en: ${s.en}`);
      ok(s.distractorWords.length === 3 && !s.distractorWords.includes(s.blankWord), `${tier} ${u.n} 3 distractors: ${s.en}`);
      ok(!/[şţŞŢ]/.test(s.ro), `${tier} comma-below diacritics: ${s.ro}`);
    }
  }
  await ensureSchoolGrade(tier);
  const cats = schoolCategories(tier);
  ok(cats.length === units.length, `${tier} one category per unit`);
  for (const c of cats) for (const l of c.lessons) {
    const lesson = getSchoolLesson(tier, l.id);
    const items = lesson.words || lesson.sentences;
    ok(items && items.length >= 8, `${tier} lesson ${l.id} resolves with items`);
  }
}

// Calendar
ok(currentWeek("2026-09-14", new Date(2026, 8, 14)) === 1, "start day is week 1");
ok(currentWeek("2026-09-14", new Date(2026, 8, 20)) === 1, "day 7 is still week 1");
ok(currentWeek("2026-09-14", new Date(2026, 8, 21)) === 2, "day 8 is week 2");
ok(currentWeek("2026-09-14", new Date(2026, 8, 1)) === 1, "before the start is week 1");
ok(currentWeek("2026-09-14", new Date(2028, 0, 1)) === UNITS_PER_YEAR, `capped at week ${UNITS_PER_YEAR}`);
ok(currentWeek("2027-02-02", new Date(2027, 1, 9)) === 2, "any start date works (February)");

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
