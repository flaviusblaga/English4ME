// School placement: the child says which grade they are in, then takes a short
// English test built from the app's own school years. The test can place them
// in their own grade or a lower one, never higher: the grade they are in is the
// ceiling. Kids (up to 14) choose from the preparatory year to grade 8, teens
// (15-18) from grade 9 to 12; a teen may still be placed in a lower grade,
// but never below grade 8 (TEEN_FLOOR): a high-school student who fails the
// test restarts from the last year of secondary school, not from beginner
// lessons, and is not tested on anything below it.
//
// The test runs in bands of grades, easiest first, three gap-fill questions a
// band. A band is passed with 2 of 3 right. At the first band failed the test
// stops and the child starts at the first grade of that band; pass every band
// and they start in their own grade. The year starts on the day of the test,
// one unit a week, as for a year a parent sets.

import { GRADE_LABELS, ensureSchoolGrade, schoolUnits, tierForGrade } from "./school.js";
import { setMemberSchoolPlacement, clearMemberSchoolPlacement } from "./profile.js";
import { t } from "./i18n.js";

export const KID_GRADES = ["cp", "1", "2", "3", "4", "5", "6", "7", "8"];
export const TEEN_GRADES = ["9", "10", "11", "12"];
const ORDER = [...KID_GRADES, ...TEEN_GRADES];
export const BANDS = [["cp", "1", "2"], ["3", "4"], ["5", "6"], ["7", "8"], ["9", "10"], ["11", "12"]];
export const PER_BAND = 3;
// The lowest grade a high-school student (grade 9-12) can be placed in.
export const TEEN_FLOOR = "8";

export function gradeIndex(grade) {
  return ORDER.indexOf(String(grade));
}

// The bands a child in `declared` grade is tested on: every band up to their
// own grade, cut at that grade.
export function bandsFor(declared) {
  const top = gradeIndex(declared);
  const bottom = lowestGradeFor(declared);
  return BANDS.map((b) => b.filter((g) => gradeIndex(g) <= top && gradeIndex(g) >= gradeIndex(bottom))).filter(
    (b) => b.length
  );
}

// The lowest grade the test can place a child in: the preparatory year, or
// grade 8 for a high-school student.
export function lowestGradeFor(declared) {
  return TEEN_GRADES.includes(String(declared)) ? TEEN_FLOOR : "cp";
}

// A saved placement made before the floor existed: a high-school student
// placed below grade 8. Such a placement is dropped and the test taken again.
export function placementBelowFloor(placement, memberKind) {
  if (!placement) return false;
  const teen = memberKind === "teen" || TEEN_GRADES.includes(String(placement.declared));
  return teen && gradeIndex(placement.grade) < gradeIndex(TEEN_FLOOR);
}

export function bandPassed(correct) {
  return correct >= 2;
}

// `results[i]` is true/false for band i; the first false decides the grade.
export function placedGrade(declared, results) {
  const bands = bandsFor(declared);
  for (let i = 0; i < bands.length; i++) {
    if (results[i] === false) return bands[i][0];
  }
  return String(declared);
}

// Three questions for one band, taken in turn from each grade of the band:
// a sentence gap from a taught unit (week 7 onwards, no reviews).
export function bandQuestions(unitsByGrade, band, rand = Math.random) {
  const qs = [];
  for (let i = 0; i < PER_BAND; i++) {
    const grade = band[i % band.length];
    const pool = (unitsByGrade[grade] || [])
      .filter((u) => u.sentences && u.n >= 7)
      .flatMap((u) => u.sentences)
      .filter((s) => !qs.some((q) => q.sentence === s));
    const s = pool[Math.floor(rand() * pool.length)];
    qs.push({
      grade,
      sentence: s,
      emoji: s.emoji,
      stem: s.blankSentence,
      answer: s.blankWord,
      options: [s.blankWord, ...s.distractorWords],
    });
  }
  return qs;
}

function todayISO(now = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

// ---- Screen controller (reuses the placement screen) -----------------------

let member = null;
let onDoneCallback = null;
let declared = null;
let bands = [];
let unitsByGrade = {};
let bandIndex = 0;
let questions = [];
let qIndex = 0;
let bandCorrect = 0;
let results = [];
let asked = 0;

function el(id) {
  return document.getElementById(id);
}

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function initSchoolPlacement({ member: m, onDone }) {
  member = m;
  onDoneCallback = onDone;
  declared = null;
  results = [];
  asked = 0;

  el("placement-quiz-view").hidden = false;
  el("placement-result-view").hidden = true;
  el("placement-lead").textContent = t("schoolPlace.gradeLead", { name: member.name });
  el("placement-progress-label").textContent = "";
  el("placement-progress-fill").style.width = "0%";
  el("placement-stem").textContent = t("schoolPlace.gradeQuestion");

  el("placement-retake-btn").onclick = () => {
    clearMemberSchoolPlacement(member.id);
    initSchoolPlacement({ member, onDone: onDoneCallback });
  };

  const grid = el("placement-options");
  grid.innerHTML = "";
  const grades = member.kind === "teen" ? TEEN_GRADES : KID_GRADES;
  for (const g of grades) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lesson-option-btn";
    btn.textContent = GRADE_LABELS[g];
    btn.addEventListener("click", () => startTest(g));
    grid.appendChild(btn);
  }
}

async function startTest(grade) {
  declared = grade;
  bands = bandsFor(declared);
  // Nothing below the preparatory year: no test to take.
  if (declared === "cp") return finish();

  const grid = el("placement-options");
  for (const b of grid.children) b.disabled = true;
  unitsByGrade = {};
  for (const g of bands.flat()) {
    const tier = tierForGrade(g);
    await ensureSchoolGrade(tier);
    unitsByGrade[g] = schoolUnits(tier);
  }
  el("placement-lead").textContent = t("schoolPlace.testLead");
  bandIndex = 0;
  startBand();
}

function startBand() {
  questions = bandQuestions(unitsByGrade, bands[bandIndex]);
  qIndex = 0;
  bandCorrect = 0;
  renderQuestion();
}

function renderQuestion() {
  const q = questions[qIndex];
  const max = bands.length * PER_BAND;
  el("placement-progress-label").textContent = `${asked + 1} / ${max}`;
  el("placement-progress-fill").style.width = `${((asked + 1) / max) * 100}%`;
  el("placement-stem").textContent = q.emoji ? `${q.emoji}  ${q.stem}` : q.stem;

  const grid = el("placement-options");
  grid.innerHTML = "";
  for (const option of shuffled(q.options)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lesson-option-btn";
    btn.textContent = option;
    btn.addEventListener("click", () => handleAnswer(option === q.answer, btn, grid));
    grid.appendChild(btn);
  }
}

function handleAnswer(correct, btn, grid) {
  for (const b of grid.children) b.disabled = true;
  if (correct) bandCorrect += 1;
  btn.classList.add(correct ? "lesson-option-btn--correct" : "lesson-option-btn--incorrect");

  setTimeout(() => {
    asked += 1;
    qIndex += 1;
    if (qIndex < questions.length) return renderQuestion();
    const passed = bandPassed(bandCorrect);
    results.push(passed);
    bandIndex += 1;
    if (passed && bandIndex < bands.length) return startBand();
    finish();
  }, 550);
}

function finish() {
  const grade = placedGrade(declared, results);
  const placement = { declared, grade, startDate: todayISO() };
  setMemberSchoolPlacement(member.id, placement);

  el("placement-quiz-view").hidden = true;
  el("placement-result-view").hidden = false;
  el("placement-result-emoji").textContent = "🏫";
  el("placement-result-title").textContent = t("schoolPlace.resultTitle", { grade: GRADE_LABELS[grade] });
  el("placement-result-sub").textContent =
    grade === declared
      ? t("schoolPlace.resultSame")
      : t("schoolPlace.resultBelow", { declared: GRADE_LABELS[declared] });

  el("placement-start-btn").onclick = () => {
    if (onDoneCallback) onDoneCallback(placement);
  };
}
