// Content validator: the mechanical half of a teacher's review.
//
// Checks every piece of lesson content that ships with the app (vocabulary,
// sentences, grammar banks, reading, placement, scenarios, phrasebank,
// "Did you know?" facts) for problems a script CAN catch reliably:
// broken structure, duplicates, American spellings, Romanian labels in the UI,
// the missing comma after a fronted "If/When/Although…" clause, and cedilla
// letters instead of real Romanian diacritics.
//
// It cannot judge meaning. "Two options are both correct" and "the marked
// answer is wrong" still need a human (or Claude) review; see the
// english4me-lesson-author skill for that checklist.
//
// Errors fail the run, unless they are listed in scripts/content-baseline.json
// (known issues, waiting to be fixed). Warnings never fail the run.
//
//   node scripts/validate-content.mjs                    check (CI)
//   node scripts/validate-content.mjs --verbose          also print every warning
//   node scripts/validate-content.mjs --update-baseline  accept today's errors as known
//
// Fixing a baselined issue is the goal: once fixed, the run reports it as
// stale, and --update-baseline drops it from the list.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const BASELINE_PATH = join(HERE, "content-baseline.json");
const args = new Set(process.argv.slice(2));

// Some modules touch localStorage at import time; give them an inert one.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };

const { LESSONS, SENTENCE_LESSONS } = await import("../js/lessons-client.js");
const { ADVANCED_LESSONS, EXPERT_LESSONS } = await import("../js/grammar-client.js");
const { ADVANCED_EXTRA, EXPERT_EXTRA } = await import("../js/grammar-extra.js");
const { ADVANCED_EXTRA2, EXPERT_EXTRA2 } = await import("../js/grammar-extra2.js");
const { TEEN_LESSONS } = await import("../js/grammar-teen.js");
const { TIER_CATEGORIES, ensureGrammarExtras } = await import("../js/lesson-structure.js");
const { BEGINNER_READING, INTERMEDIATE_READING, READING_PASSAGES, TEEN_READING, READING_SETS } = await import("../js/reading-client.js");
const { PLACEMENT_QUESTIONS } = await import("../js/placement-client.js");
const { SCENARIOS } = await import("../js/scenarios-client.js");
const { SCENARIO_LESSONS } = await import("../js/scenario-lessons.data.js");
const { PHRASEBANK } = await import("../js/phrasebank.data.js");
const { FACTS } = await import("../js/didyouknow.data.js");
const { PROFILES } = await import("../js/profile.js");
await ensureGrammarExtras();

const ADVANCED = [...ADVANCED_LESSONS, ...ADVANCED_EXTRA, ...ADVANCED_EXTRA2];
const EXPERT = [...EXPERT_LESSONS, ...EXPERT_EXTRA, ...EXPERT_EXTRA2];

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------
const issues = []; // { level: "error"|"warning", rule, where, detail }
const error = (rule, where, detail) => issues.push({ level: "error", rule, where, detail });
const warn = (rule, where, detail) => issues.push({ level: "warning", rule, where, detail });
const fingerprint = (i) => `${i.rule} | ${i.where} | ${i.detail}`;
const short = (s, n = 90) => { s = String(s ?? ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
const norm = (s) => String(s ?? "").toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();

// ---------------------------------------------------------------------------
// Language rules
// ---------------------------------------------------------------------------

// British English is the house standard. Spelling variants are errors.
const AME_SPELLING = /\b(colors?|colored|colorful|favorites?|centers?|theaters?|gray|traveling|traveled|traveler|canceled|canceling|neighbors?|neighborhood|behaviors?|humor|honor|flavors?|labor|math|mom|moms|analyze[ds]?|catalog|defense|license|practicing|jewelry|pajamas|aluminum)\b/i;
// American vocabulary: a warning, because a kid's word list may want both.
const AME_WORDS = /\b(cookies?|candy|candies|fries|eraser|soccer|apartments?|vacations?|movies?|stores?|sidewalk|trash|garbage|pants|elevator|flashlight|zip code|gas station|check mark|mailbox|faucet|diaper)\b/i;

// A sentence that opens with a subordinate clause needs a comma before the
// main clause. Questions are exempt ("When is your birthday?").
const FRONTED_CLAUSE = /^(if(?! only)|when|although|though|even though|unless|while|whereas|as soon as|whenever|wherever|once(?! upon| in a)|in my opinion|after that|because)\b/i;
function missingComma(sentence) {
  const s = sentence.trim();
  if (!s || /\?["”]?$/.test(s)) return false;
  if (!FRONTED_CLAUSE.test(s)) return false;
  return !s.includes(",") && !s.includes("—") && !s.includes(";");
}
const sentencesOf = (text) => String(text ?? "").split(/(?<=[.!?])\s+/).filter(Boolean);

// Romanian: comma-below letters (ș ț) are correct; cedilla letters (ş ţ) are not.
const CEDILLA = /[şţŞŢ]/;
// UI labels must be English (see CLAUDE.md "Language"). Diacritics or common
// Romanian words in a label give it away.
const RO_LABEL = /[ăâîșțĂÂÎȘȚşţ]|\b(si|și|din|cu|despre|lumea|cum|mea|natura|vocabular|timpuri|verbe|reguli|perechi|marcatori|substantivizare|idiomuri|proverbe|adverbe|acordul|comparatii|structuri|fraza|precizie|nuanta|cuvinte|forma|expresii|capcane|stil|registru|formulezi|trecut|viitor|obiceiuri|vorbire|intrebari|pasiv|cauzativ|relative si|conditionale|gerunziu|tipare|articole|nenumarabile|cantitati|determinanti|comparatii|ordinea|deductie|obligatie|contrast si|scop|intensitate|scurte|particula|prepozitie|dificile|ortografie|generale|birou|corp|bani|timp|fixe|confuzii|prieteni|falsi|greseli|frecvente|omofone|pozitia|nuante|cantitate|inversiune|scindare|ireal|fine|elipsa|emfaza|reformulare|formal si|prudenta|academice|conotatie|colocatii|golite|formarea|conectori|subiect|duble)\b/i;

function checkEnglish(where, text, { comma = true } = {}) {
  if (!text) return;
  const m = String(text).match(AME_SPELLING);
  if (m) error("british-spelling", where, `"${m[0]}" in: ${short(text)}`);
  const w = String(text).match(AME_WORDS);
  if (w) warn("british-vocabulary", where, `"${w[0]}" in: ${short(text)}`);
  if (comma) for (const s of sentencesOf(text)) if (missingComma(s)) error("comma-after-clause", where, short(s));
}
function checkRomanian(where, text) {
  if (text && CEDILLA.test(text)) error("cedilla-diacritics", where, short(text));
}
function checkLabel(where, label) {
  if (!label) { error("structure", where, "missing label"); return; }
  if (RO_LABEL.test(label)) error("label-not-english", where, label);
  checkEnglish(where, label, { comma: false });
}

// ---------------------------------------------------------------------------
// Beginner vocabulary
// ---------------------------------------------------------------------------
{
  const seen = new Map();
  for (const theme of LESSONS) {
    const at = `beginner/${theme.id}`;
    checkLabel(at, theme.label);
    for (const w of theme.words || []) {
      const where = `${at}/${w.en}`;
      for (const f of ["en", "ro", "emoji", "example"]) if (!w[f]) error("structure", where, `missing ${f}`);
      checkEnglish(where, w.en, { comma: false });
      checkEnglish(where, w.example);
      checkRomanian(where, w.ro);
      const key = norm(w.en);
      if (seen.has(key)) error("duplicate", where, `also in ${seen.get(key)}`);
      else seen.set(key, at);
      const stem = norm(w.en).split(" ").pop().replace(/(es|s|y)$/, "");
      if (w.example && stem && !norm(w.example).includes(stem.slice(0, Math.max(3, stem.length - 1))))
        warn("example-missing-word", where, short(w.example));
    }
  }
}

// ---------------------------------------------------------------------------
// Intermediate sentences
// ---------------------------------------------------------------------------
{
  const seen = new Map();
  for (const theme of SENTENCE_LESSONS) {
    const at = `intermediate/${theme.id}`;
    checkLabel(at, theme.label);
    for (const s of theme.sentences || []) {
      const where = `${at}/${short(s.en, 40)}`;
      for (const f of ["en", "ro", "blankWord", "blankSentence"]) if (!s[f]) error("structure", where, `missing ${f}`);
      checkEnglish(where, s.en);
      checkRomanian(where, s.ro);
      const key = norm(s.en);
      if (seen.has(key)) error("duplicate", where, `also in ${seen.get(key)}`);
      else seen.set(key, at);
      if (s.blankWord && s.blankSentence) {
        const expected = s.en.replace(s.blankWord, "____");
        if (!s.en.includes(s.blankWord)) error("structure", where, `blankWord "${s.blankWord}" not in sentence`);
        else if (expected !== s.blankSentence) error("structure", where, `blankSentence does not match: ${short(s.blankSentence)}`);
      }
      const d = s.distractorWords || [];
      if (d.length !== 3) error("structure", where, `expected 3 distractors, got ${d.length}`);
      const all = [s.blankWord, ...d].map((x) => String(x).toLowerCase());
      if (new Set(all).size !== all.length) error("structure", where, `a distractor repeats or equals the answer: ${all.join("/")}`);
      // Same inflection, different verbs (runs / sleeps / sits): usually more
      // than one fits the sentence. A tense drill (played / play / plays) is fine.
      const suffix = (x) => (/ing$/.test(x) ? "ing" : /ed$/.test(x) ? "ed" : /s$/.test(x) ? "s" : "");
      const sfx = suffix(all[0]);
      if (sfx && all.every((x) => !x.includes(" ") && suffix(x) === sfx)) {
        const stems = new Set(all.map((x) => x.slice(0, 3)));
        if (stems.size === all.length) warn("maybe-ambiguous", where, `check only one fits: ${all.join(" / ")}`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Grammar banks (Advanced, Expert, Teen)
// ---------------------------------------------------------------------------
{
  // Teen has its own bank; duplicates are checked within each audience
  // (kids: Advanced + Expert, teens: Teen), since nobody sees both.
  for (const banks of [[["advanced", ADVANCED], ["expert", EXPERT]], [["teen", TEEN_LESSONS]]]) {
  const seenQ = new Map();
  const seenFilled = new Map();
  for (const [tier, bank] of banks) {
    for (const theme of bank) {
      const at = `${tier}/${theme.id}`;
      checkLabel(at, theme.label);
      const qs = theme.questions || [];
      if (qs.length < 8) warn("thin-theme", at, `${qs.length} questions`);
      for (const q of qs) {
        const where = `${at}/${short(q.q, 50)}`;
        if (!q.q) error("structure", where, "missing question");
        if (!Array.isArray(q.options) || q.options.length !== 4) error("structure", where, "needs exactly 4 options");
        if (!(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < (q.options || []).length)) error("structure", where, "correct index out of range");
        if (!q.explain) error("structure", where, "missing explain");
        const opts = (q.options || []).map((o) => String(o).toLowerCase().trim());
        if (new Set(opts).size !== opts.length) error("structure", where, "duplicate options");
        const answer = (q.options || [])[q.correct];
        const filled = q.q.includes("____") ? q.q.replace("____", answer === "—" ? "" : answer) : `${q.q} ${answer}`;
        checkEnglish(where, filled.replace(/\s+/g, " "));
        // The explanation may name the American form on purpose ("American spells it traveling").
        if (!/american/i.test(q.explain || "")) checkEnglish(where, q.explain, { comma: false });
        if (/\blet us\b/i.test(filled)) warn("unnatural-uncontracted", where, short(filled));
        const kq = norm(q.q);
        if (seenQ.has(kq)) error("duplicate", where, `same question in ${seenQ.get(kq)}`);
        else seenQ.set(kq, at);
        const kf = norm(filled).replace(/\blet's\b/g, "let us");
        if (seenFilled.has(kf) && seenFilled.get(kf) !== at) error("duplicate", where, `same sentence in ${seenFilled.get(kf)}`);
        else seenFilled.set(kf, at);
      }
    }
  }
  }
}

// Repeated teaching points across the grammar banks: the same 4-word chunk
// around the answer in two different themes ("call it a day" twice). Teen sees
// both banks, so a repeat there is a wasted question. Warning only.
{
  for (const banks of [[["advanced", ADVANCED], ["expert", EXPERT]], [["teen", TEEN_LESSONS]]]) {
  const chunks = new Map();
  for (const [tier, bank] of banks) {
    for (const theme of bank) {
      for (const q of theme.questions || []) {
        const answer = (q.options || [])[q.correct];
        if (!q.q.includes("____") || !answer || answer === "—") continue;
        const words = norm(q.q.replace("____", ` ${answer} `).replace(/\blet's\b/gi, "let us")).split(" ");
        const ans = norm(answer).split(" ")[0];
        for (let i = 0; i + 4 <= words.length; i++) {
          const g = words.slice(i, i + 4);
          if (!g.includes(ans)) continue;
          const key = g.join(" ");
          const list = chunks.get(key) || new Set();
          list.add(`${tier}/${theme.id}`);
          chunks.set(key, list);
        }
      }
    }
  }
  // One warning per pair of themes, listing the shared chunks.
  const byPair = new Map();
  for (const [chunk, themes] of chunks) {
    if (themes.size < 2) continue;
    const pair = [...themes].sort().join(" + ");
    byPair.set(pair, [...(byPair.get(pair) || []), chunk]);
  }
  for (const [pair, list] of byPair) warn("repeated-chunk", pair, list.map((c) => `"${c}"`).join(", "));
  }
}

// ---------------------------------------------------------------------------
// Lesson menu labels (every tier, incl. the generated Teen map)
// ---------------------------------------------------------------------------
for (const [tier, cats] of Object.entries(TIER_CATEGORIES)) {
  for (const c of cats) {
    checkLabel(`menu/${tier}/${c.id}`, c.label);
    for (const l of c.lessons || []) checkLabel(`menu/${tier}/${l.id}`, l.label);
  }
}

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------
{
  const seen = new Map();
  for (const [set, passages] of [["beginner", BEGINNER_READING], ["intermediate", INTERMEDIATE_READING], ["expert", READING_PASSAGES], ["teen", TEEN_READING]]) {
    for (const p of passages) {
      const where = `reading/${set}/${p.id || p.title}`;
      if (!p.id) error("structure", where, "missing id");
      if (!p.title || !p.text) error("structure", where, "missing title or text");
      checkEnglish(where, p.title, { comma: false });
      checkEnglish(where, p.text);
      if (seen.has(p.id)) error("duplicate", where, `id also in ${seen.get(p.id)}`);
      else seen.set(p.id, set);
      for (const q of p.questions || []) {
        const w = `${where}/${short(q.q, 40)}`;
        if (!(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < (q.options || []).length)) error("structure", w, "correct index out of range");
        if (new Set((q.options || []).map((o) => o.toLowerCase())).size !== (q.options || []).length) error("structure", w, "duplicate options");
        checkEnglish(w, q.q, { comma: false });
      }
      if ((p.questions || []).length < 3) warn("thin-reading", where, `${(p.questions || []).length} questions`);
    }
  }
  // Every profile that shows reading must map to its own passage set,
  // otherwise it silently falls back to the Expert passages.
  for (const prof of PROFILES) {
    if (!prof.features?.reading) continue;
    if (!READING_SETS[prof.contentTier]) error("reading-set-missing", `profile/${prof.id}`, `no READING_SETS entry for tier "${prof.contentTier}"`);
  }
}

// ---------------------------------------------------------------------------
// Placement test
// ---------------------------------------------------------------------------
for (const [i, q] of PLACEMENT_QUESTIONS.entries()) {
  const where = `placement/${i + 1}/${short(q.stem, 40)}`;
  const correct = (q.options || []).filter((o) => o.correct).length;
  if (correct !== 1) error("structure", where, `${correct} options marked correct`);
  const texts = (q.options || []).map((o) => o.text.toLowerCase());
  if (new Set(texts).size !== texts.length) error("structure", where, "duplicate options");
  checkEnglish(where, q.stem, { comma: false });
}

// ---------------------------------------------------------------------------
// Adult: scenarios + phrasebank
// ---------------------------------------------------------------------------
{
  const REGISTERS = new Set(["formal", "neutral", "direct"]);
  for (const s of SCENARIOS) {
    const where = `scenario/${s.id}`;
    checkEnglish(where, s.label, { comma: false });
    const lesson = SCENARIO_LESSONS[s.id];
    if (!lesson) { error("scenario-brief-missing", where, "no entry in scenario-lessons.data.js"); continue; }
    for (const f of ["goal", "tip", "warmup"]) if (!lesson[f]) error("structure", where, `missing ${f}`);
    if ((lesson.phrases || []).length !== 4) warn("structure", where, `${(lesson.phrases || []).length} phrases (house style: 4)`);
    for (const p of lesson.phrases || []) {
      if (!REGISTERS.has(p.register)) error("structure", where, `bad register "${p.register}"`);
      checkEnglish(where, p.text);
    }
    checkEnglish(where, lesson.goal);
    checkEnglish(where, lesson.tip);
    checkEnglish(where, lesson.warmup);
  }
  for (const id of Object.keys(SCENARIO_LESSONS)) if (!SCENARIOS.some((s) => s.id === id)) warn("orphan-scenario-brief", `scenario/${id}`, "brief with no scenario in the picker");

  const seen = new Map();
  for (const cat of PHRASEBANK) {
    for (const p of cat.phrases || []) {
      const where = `phrasebank/${cat.category}/${short(p.text, 40)}`;
      if (!p.text || !p.context) error("structure", where, "missing text or context");
      if (!REGISTERS.has(p.register)) error("structure", where, `bad register "${p.register}"`);
      checkEnglish(where, p.text);
      const k = norm(p.text);
      if (seen.has(k)) error("duplicate", where, `also in ${seen.get(k)}`);
      else seen.set(k, cat.category);
    }
  }
}

// ---------------------------------------------------------------------------
// "Did you know?" facts (English reading line + Romanian translation)
// ---------------------------------------------------------------------------
for (const f of FACTS) {
  const where = `didyouknow/${f.id}`;
  if (!f.en || !f.ro) { error("structure", where, "missing en or ro"); continue; }
  checkEnglish(where, f.en);
  checkRomanian(where, f.ro);
}

// ---------------------------------------------------------------------------
// Baseline + output
// ---------------------------------------------------------------------------
const errors = issues.filter((i) => i.level === "error");
// Warnings a teacher has read and judged fine. The fingerprint includes the
// options, so editing a reviewed item brings its warning back.
const REVIEWED_PATH = join(HERE, "content-reviewed.json");
const reviewed = new Set(existsSync(REVIEWED_PATH) ? JSON.parse(readFileSync(REVIEWED_PATH, "utf8")).warnings : []);
const allWarnings = issues.filter((i) => i.level === "warning");
const warnings = allWarnings.filter((i) => !reviewed.has(fingerprint(i)));

if (args.has("--update-baseline")) {
  const list = [...new Set(errors.map(fingerprint))].sort();
  writeFileSync(BASELINE_PATH, JSON.stringify({
    note: "Known content errors, accepted so CI stays green while they are fixed. Fix them, then run `npm run check:content -- --update-baseline` to shrink this list. Never add to it by hand to silence a new error.",
    errors: list,
  }, null, 2) + "\n");
  console.log(`Baseline written: ${list.length} known errors.`);
  process.exit(0);
}

const baseline = new Set(existsSync(BASELINE_PATH) ? JSON.parse(readFileSync(BASELINE_PATH, "utf8")).errors : []);
const current = new Set(errors.map(fingerprint));
const fresh = errors.filter((e) => !baseline.has(fingerprint(e)));
const stale = [...baseline].filter((f) => !current.has(f));

const byRule = (list) => list.reduce((m, i) => m.set(i.rule, (m.get(i.rule) || 0) + 1), new Map());
const summary = (list) => [...byRule(list)].map(([r, n]) => `${r} ${n}`).join(", ") || "none";

console.log(`Content check: ${errors.length} errors (${errors.length - fresh.length} known), ${warnings.length} warnings (${allWarnings.length - warnings.length} reviewed).`);
console.log(`  errors by rule:   ${summary(errors)}`);
console.log(`  warnings by rule: ${summary(warnings)}`);

if (args.has("--verbose")) {
  for (const i of [...errors, ...warnings]) console.log(`  [${i.level}] ${fingerprint(i)}`);
}
if (stale.length) {
  console.log(`\n${stale.length} known error(s) are fixed. Run \`npm run check:content -- --update-baseline\` to drop them:`);
  for (const s of stale) console.log(`  fixed: ${s}`);
}
if (fresh.length) {
  console.log(`\n${fresh.length} NEW error(s):`);
  for (const e of fresh) console.log(`  ${fingerprint(e)}`);
  process.exit(1);
}
console.log("\nNo new content errors.");
