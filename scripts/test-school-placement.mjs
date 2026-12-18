// School placement test (js/school-placement.js): the grade the child says is
// the ceiling, the bands are cut at it, and every question has one answer.
// Run: node --no-warnings scripts/test-school-placement.mjs
import { bandsFor, placedGrade, bandQuestions, gradeIndex, KID_GRADES, TEEN_GRADES, PER_BAND } from "../js/school-placement.js";

const files = {
  cp: "gcp", 1: "g1", 2: "g2", 3: "g3", 4: "g4", 5: "g5", 6: "g6",
  7: "g7", 8: "g8", 9: "g9", 10: "g10", 11: "g11", 12: "g12",
};
const unitsByGrade = {};
for (const [g, f] of Object.entries(files)) {
  const mod = await import(`../js/school-${f}.js`);
  unitsByGrade[g] = Object.values(mod)[0];
}

let pass = 0, fail = 0;
function check(ok, msg) {
  if (ok) pass++;
  else { fail++; console.log("FAIL " + msg); }
}

const ALL = [...KID_GRADES, ...TEEN_GRADES];
for (const declared of ALL) {
  const bands = bandsFor(declared);
  // The last band ends at the declared grade; nothing above it is tested.
  check(bands.at(-1).at(-1) === declared, `${declared}: last band ends at the grade`);
  check(bands.flat().every((g) => gradeIndex(g) <= gradeIndex(declared)), `${declared}: no band above the grade`);

  // Every pass/fail pattern places at or below the declared grade.
  for (let mask = 0; mask < 1 << bands.length; mask++) {
    const results = bands.map((_, i) => Boolean(mask & (1 << i)));
    const placed = placedGrade(declared, results);
    check(gradeIndex(placed) <= gradeIndex(declared), `${declared}: placed ${placed} above the grade`);
  }
  check(placedGrade(declared, bands.map(() => true)) === declared, `${declared}: all passed → own grade`);
  check(placedGrade(declared, [false]) === "cp", `${declared}: first band failed → preparatory year`);

  // Questions: three a band, the answer among four different options.
  for (const band of bands) {
    for (let run = 0; run < 5; run++) {
      const qs = bandQuestions(unitsByGrade, band);
      check(qs.length === PER_BAND, `${declared}: ${PER_BAND} questions a band`);
      for (const q of qs) {
        check(band.includes(q.grade), `${declared}: question from the band`);
        check(q.options.length === 4 && new Set(q.options).size === 4, `${declared}: 4 different options`);
        check(q.options.includes(q.answer) && q.stem.includes("____"), `${declared}: answer present, gap in stem`);
      }
      check(new Set(qs.map((q) => q.sentence)).size === qs.length, `${declared}: no repeated question in a band`);
    }
  }
}
// Example from the spec: a grade 5 child who fails grades 3-4 starts in grade 3.
check(placedGrade("5", [true, false]) === "3", "grade 5, fails band 3-4 → grade 3");
check(placedGrade("12", [true, true, true, true, true, false]) === "11", "grade 12, fails band 11-12 → grade 11");

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
