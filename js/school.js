// School year: a child whose parent has set a school grade follows that
// grade's year of English, one unit a week, counted from the start date the
// parent chose (so it works in any school year, and for children who don't
// study English at school). Topics follow the official Romanian programme
// (docs/curriculum-ro.md); all content is the app's own.
//
// Each grade is a content tier of its own ("g3" …). A unit becomes two lessons:
//   <grade>-uNN-words  new words (Playroom engine)
//   <grade>-uNN-use    the same language in sentences (Adventure engine)
// A review unit draws its lessons from the units it reviews.

export const UNITS_PER_YEAR = 36;

// Grades the app has content for. A grade appears in the parent's picker as
// soon as its first units exist; units not written yet are simply not listed.
const GRADE_LOADERS = {
  "cp": () => import("./school-gcp.js").then((m) => m.GCP_UNITS),
  "1": () => import("./school-g1.js").then((m) => m.G1_UNITS),
  "2": () => import("./school-g2.js").then((m) => m.G2_UNITS),
  "3": () => import("./school-g3.js").then((m) => m.G3_UNITS),
  "4": () => import("./school-g4.js").then((m) => m.G4_UNITS),
  "5": () => import("./school-g5.js").then((m) => m.G5_UNITS),
  "6": () => import("./school-g6.js").then((m) => m.G6_UNITS),
  "7": () => import("./school-g7.js").then((m) => m.G7_UNITS),
  "8": () => import("./school-g8.js").then((m) => m.G8_UNITS),
  "9": () => import("./school-g9.js").then((m) => m.G9_UNITS),
  "10": () => import("./school-g10.js").then((m) => m.G10_UNITS),
  "11": () => import("./school-g11.js").then((m) => m.G11_UNITS),
  "12": () => import("./school-g12.js").then((m) => m.G12_UNITS),
};

// English labels with the Romanian school name alongside, so a parent
// recognises the grade at once.
export const GRADE_LABELS = {
  cp: "Preparatory year (clasa pregătitoare)", "1": "Grade 1 (clasa I)", "2": "Grade 2 (clasa a II-a)",
  "3": "Grade 3 (clasa a III-a)", "4": "Grade 4 (clasa a IV-a)", "5": "Grade 5 (clasa a V-a)",
  "6": "Grade 6 (clasa a VI-a)", "7": "Grade 7 (clasa a VII-a)", "8": "Grade 8 (clasa a VIII-a)",
  "9": "Grade 9 (clasa a IX-a)", "10": "Grade 10 (clasa a X-a)", "11": "Grade 11 (clasa a XI-a)",
  "12": "Grade 12 (clasa a XII-a)",
};

// Where a grade's lesson progress lives in the child's state file.
export function schoolStateKey(tier) {
  return `school_${tier}`;
}

// Which module bonus a finished school year earns (the families' reward
// settings are per level, so a grade borrows the level it sits closest to).
export function bonusTierForGrade(tier) {
  const g = tier.slice(1);
  if (g === "cp" || Number(g) <= 4) return "beginner";
  if (Number(g) <= 6) return "intermediate";
  if (Number(g) <= 8) return "advanced";
  return "expert";
}

// A grade is offered to parents only once its whole year (36 units) is
// written: a family must never start a year that stops half-way. Add a grade
// here when scripts/test-school.mjs shows it complete.
const READY_GRADES = new Set(["cp", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]);

export function gradeHasContent(grade) {
  return READY_GRADES.has(String(grade)) && Object.prototype.hasOwnProperty.call(GRADE_LOADERS, String(grade));
}

// For tests: every grade that has some content, ready or not.
export function gradesWithContent() {
  return Object.keys(GRADE_LOADERS);
}

export function tierForGrade(grade) {
  return `g${grade}`;
}

export function isSchoolTier(tier) {
  return typeof tier === "string" && /^g(\d+|cp)$/.test(tier);
}

function gradeOfTier(tier) {
  return tier.slice(1);
}

// The current week of the year: week 1 on the start date and the six days
// after it, and so on. Before the start date it is week 1 too.
export function currentWeek(startDate, today = new Date()) {
  if (!startDate) return 1;
  const start = new Date(startDate + "T00:00:00");
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.floor((now - start) / 86400000);
  if (days < 0) return 1;
  return Math.min(UNITS_PER_YEAR, Math.floor(days / 7) + 1);
}

// ---- Loaded content --------------------------------------------------------
const loaded = {}; // tier → units

export async function ensureSchoolGrade(tier) {
  if (!isSchoolTier(tier)) return;
  if (loaded[tier]) return;
  const loader = GRADE_LOADERS[gradeOfTier(tier)];
  if (!loader) throw new Error(`No content for ${tier}`);
  loaded[tier] = await loader();
}

// The units of a loaded grade (for the placement test).
export function schoolUnits(tier) {
  return units(tier);
}

function units(tier) {
  const u = loaded[tier];
  if (!u) throw new Error(`School grade ${tier} not loaded (call ensureSchoolGrade first)`);
  return u;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function unitWords(tier, unit) {
  if (unit.words) return unit.words;
  return units(tier).filter((u) => (unit.review || []).includes(u.n)).flatMap((u) => u.words || []);
}

function unitSentences(tier, unit) {
  if (unit.sentences) return unit.sentences;
  return units(tier).filter((u) => (unit.review || []).includes(u.n)).flatMap((u) => u.sentences || []);
}

// Categories in the same shape as lesson-structure's TIER_CATEGORIES: one
// category per unit, each with its two lessons. `week` is the unit number, so
// the menu can lock units the calendar has not reached yet.
export function schoolCategories(tier) {
  return units(tier).map((u) => ({
    id: `${tier}-u${pad(u.n)}`,
    label: `Week ${u.n} · ${u.title}`,
    emoji: u.emoji,
    week: u.n,
    lessons: [
      { id: `${tier}-u${pad(u.n)}-words`, label: u.review ? "Review the words" : "New words", emoji: "🔤", week: u.n },
      { id: `${tier}-u${pad(u.n)}-use`, label: u.review ? "Review the sentences" : "Use them", emoji: "💬", week: u.n },
    ],
  }));
}

// A lesson in the shape the engines expect: { words } or { sentences }.
export function getSchoolLesson(tier, lessonId) {
  const m = /-u(\d+)-(words|use)$/.exec(lessonId);
  const unit = m && units(tier).find((u) => u.n === Number(m[1]));
  if (!unit) throw new Error(`Unknown ${tier} lesson: ${lessonId}`);
  const label = `Week ${unit.n} · ${unit.title}`;
  return m[2] === "words"
    ? { id: lessonId, label, emoji: unit.emoji, unit: unit.n, words: unitWords(tier, unit) }
    : { id: lessonId, label, emoji: unit.emoji, sentences: unitSentences(tier, unit) };
}

// Words of the grade up to unit `upTo` (all of them when omitted): the pool a
// lesson draws its wrong options from, so a child never meets a word from a
// unit they haven't reached yet.
export function schoolWordPool(tier, upTo = Infinity) {
  return units(tier).filter((u) => u.n <= upTo).flatMap((u) => u.words || []);
}

// The whole year counts, written or not: the year-end bonus is for 36 weeks.
export function schoolLessonTotal() {
  return UNITS_PER_YEAR * 2;
}

// Is this unit open in the given week?
export function unitOpen(week, currentWeekNumber) {
  return week <= currentWeekNumber;
}
