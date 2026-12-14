// Lesson structure: CATEGORIES → LESSONS, every lesson exactly 50 exercises.
//
// WHY THIS EXISTS
// Rareș finished all 50 Beginner lessons in two days. Each was 8 words × 2
// exercises = 16, and each paid 20 minutes of screen time — so 800 exercises
// bought 1000 minutes (nearly 17 hours). The lessons were too small for what
// they paid.
//
// The fix is not to cut the reward but to make a "lesson" mean something:
// one lesson is now 50 exercises drawn from several themes at once, grouped
// under a category so the menu stays navigable. Same 20 minutes, roughly a
// third of the lessons, three times the work per lesson.
//
//   Beginner      50 → 17 lessons
//   Intermediate  20 → 10 lessons
//   Advanced       6 → 17 lessons
//   Expert         4 → 17 lessons
//
// Advanced and Expert started far smaller than Beginner, which meant an older
// child earned a quarter of the rewards for the same effort. Two things fixed
// that: four exercise types per grammar question instead of one (see
// js/grammar-client.js), and new question banks (grammar-extra.js and
// grammar-extra2.js) taking both tiers to 34 themes.
//
// The Beginner and Intermediate content is untouched — a lesson there is just a
// BUNDLE of existing themes, which is why no words or sentences were rewritten.

import {
  LESSONS,
  SENTENCE_LESSONS,
  buildWordQuestion,
  buildSentenceQuestion,
} from "./lessons-client.js";
import { ADVANCED_LESSONS, EXPERT_LESSONS, buildGrammarQuestion } from "./grammar-client.js";
import { isSchoolTier, schoolCategories, getSchoolLesson, schoolLessonTotal } from "./school.js";

export const EXERCISES_PER_LESSON = 50;

// grammar-extra.js + grammar-extra2.js hold ~91 KB of Advanced/Expert question
// banks. Only the Advanced/Expert/Teen tiers ever touch them, so they are
// LAZY-LOADED (see ensureGrammarExtras) rather than imported at boot — a
// Beginner/Intermediate child (the common case) never downloads them. Until
// they load, the grammar banks hold only the base themes from grammar-client.
// `let` so ensureGrammarExtras can swap in the full banks once.
let ADVANCED_ALL = [...ADVANCED_LESSONS];
let EXPERT_ALL = [...EXPERT_LESSONS];

// Full banks per tier: the original themes plus the Advanced/Expert additions.
// The TEEN tier (14-18) has its own bank, js/grammar-teen.js.
// advanced/expert/teen start base-only and are filled in by ensureGrammarExtras.
const BANKS = {
  beginner: LESSONS,
  intermediate: SENTENCE_LESSONS,
  advanced: ADVANCED_ALL,
  expert: EXPERT_ALL,
  teen: [], // filled by ensureGrammarExtras from js/grammar-teen.js
};

// Which tiers depend on the lazy-loaded extras. A flow that enters one of these
// tiers must `await ensureGrammarExtras()` before reading the grammar
// structure or resolving a grammar lesson's items.
export const GRAMMAR_TIERS = new Set(["advanced", "expert", "teen"]);

// Which field holds a theme's items, per tier.
const ITEMS_FIELD = {
  beginner: "words",
  intermediate: "sentences",
  advanced: "questions",
  expert: "questions",
  teen: "questions",
};

// Exercise types in the order a lesson cycles through them. Each pass drills
// every item once, so a 24-word lesson uses the first two types fully and dips
// into the third — recognition first, production after, which is the order the
// spaced-repetition tiers already use.
const CYCLE_TYPES = {
  beginner: ["picture", "translation", "en-ro", "spell", "listen", "say"],
  intermediate: ["fill-blank", "unscramble", "picture-sentence", "listen-sentence", "say-sentence"],
  // Four ways to drill one question (see js/grammar-client.js). This is what
  // lets the grammar tiers hold as many lessons as the vocabulary ones without
  // asking the same question over and over.
  advanced: ["grammar-mcq", "grammar-fix", "grammar-why", "grammar-recall"],
  expert: ["grammar-mcq", "grammar-fix", "grammar-why", "grammar-recall"],
  teen: ["grammar-mcq", "grammar-fix", "grammar-why", "grammar-recall"],
};

// ---------------------------------------------------------------------------
// The structure. `themes` are ids from the tier's bank; a lesson's items are
// all of those themes' items concatenated.
// ---------------------------------------------------------------------------
export const TIER_CATEGORIES = {
  beginner: [
    {
      id: "beg-me", label: "Me and my family", emoji: "🏡",
      lessons: [
        { id: "beg-me-1", label: "Family and the body", emoji: "👨‍👩‍👧", themes: ["family", "body", "more-body"] },
        { id: "beg-me-2", label: "How I feel", emoji: "😊", themes: ["feelings", "more-feelings", "actions"] },
        { id: "beg-me-3", label: "At home", emoji: "🛋️", themes: ["house", "bathroom", "kitchen-items"] },
        { id: "beg-me-4", label: "Clothes and health", emoji: "👕", themes: ["clothes", "accessories", "medical"] },
      ],
    },
    {
      id: "beg-nature", label: "Animals and nature", emoji: "🐾",
      lessons: [
        { id: "beg-nat-1", label: "Pets and farm animals", emoji: "🐶", themes: ["animals", "farm-animals", "birds"] },
        { id: "beg-nat-2", label: "Wild and sea animals", emoji: "🦁", themes: ["wild-animals", "sea-animals", "insects"] },
        { id: "beg-nat-3", label: "Nature around us", emoji: "🌳", themes: ["nature", "garden", "weather"] },
        { id: "beg-nat-4", label: "Seasons and space", emoji: "🌍", themes: ["seasons", "space"] },
      ],
    },
    {
      id: "beg-food", label: "Food", emoji: "🍎",
      lessons: [
        { id: "beg-food-1", label: "Everyday food", emoji: "🥗", themes: ["food", "fruits", "vegetables", "breakfast"] },
        { id: "beg-food-2", label: "Sweets and restaurants", emoji: "🍰", themes: ["desserts", "fast-food", "world-food"] },
      ],
    },
    {
      id: "beg-play", label: "School and play", emoji: "🎒",
      lessons: [
        { id: "beg-play-1", label: "At school", emoji: "✏️", themes: ["school", "stationery", "toys"] },
        { id: "beg-play-2", label: "Sports and music", emoji: "⚽", themes: ["sports", "active-sports", "music"] },
        { id: "beg-play-3", label: "Parties and stories", emoji: "🎉", themes: ["party", "fantasy"] },
      ],
    },
    {
      id: "beg-world", label: "The city and things", emoji: "🏙️",
      lessons: [
        { id: "beg-world-1", label: "Colours, numbers, and shapes", emoji: "🎨", themes: ["colors", "numbers", "shapes"] },
        { id: "beg-world-2", label: "Transport", emoji: "🚗", themes: ["transport", "more-vehicles", "time"] },
        { id: "beg-world-3", label: "Places and jobs", emoji: "🏢", themes: ["places", "jobs", "money"] },
        { id: "beg-world-4", label: "Tools and adventures", emoji: "🔧", themes: ["tools", "electronics", "camping"] },
      ],
    },
  ],

  intermediate: [
    {
      id: "int-daily", label: "Everyday life", emoji: "💬",
      lessons: [
        { id: "int-daily-1", label: "Routine and family", emoji: "🕗", themes: ["daily-routines", "family"] },
        { id: "int-daily-2", label: "School and food", emoji: "🍽️", themes: ["school", "food"] },
        { id: "int-daily-3", label: "Weekend and daily life", emoji: "🌤️", themes: ["weekend", "daily-life-long"] },
      ],
    },
    {
      id: "int-form", label: "Building sentences", emoji: "🗣️",
      lessons: [
        { id: "int-form-1", label: "Questions and prepositions", emoji: "❓", themes: ["questions", "prepositions"] },
        { id: "int-form-2", label: "Descriptions and connectors", emoji: "🔗", themes: ["describing", "connectors"] },
      ],
    },
    {
      id: "int-world", label: "My world", emoji: "🌍",
      lessons: [
        { id: "int-world-1", label: "Animals and weather", emoji: "🐾", themes: ["animals", "weather"] },
        { id: "int-world-2", label: "Hobbies and my town", emoji: "🎸", themes: ["hobbies", "my-town"] },
        { id: "int-world-3", label: "Health and shopping", emoji: "🛒", themes: ["health", "shopping"] },
      ],
    },
    {
      id: "int-story", label: "Stories and plans", emoji: "📖",
      lessons: [
        { id: "int-story-1", label: "Longer sentences and events", emoji: "📚", themes: ["longer-sentences", "past-stories"] },
        { id: "int-story-2", label: "Plans and opinions", emoji: "💭", themes: ["future-plans", "opinions"] },
      ],
    },
  ],

  advanced: [
    {
      id: "adv-tenses", label: "Verb tenses", emoji: "⏳",
      lessons: [
        { id: "adv-tenses-1", label: "Past and present perfect", emoji: "🕰️", themes: ["past-tenses", "present-perfect"] },
        { id: "adv-tenses-2", label: "Future and future perfect", emoji: "🔮", themes: ["future-forms", "future-perfect"] },
        { id: "adv-tenses-3", label: "Past habits and time clauses", emoji: "⏮️", themes: ["used-to-would", "time-clauses"] },
        { id: "adv-tenses-4", label: "Reported speech and indirect questions", emoji: "💬", themes: ["reported-speech", "indirect-questions"] },
      ],
    },
    {
      id: "adv-structures", label: "Sentence structures", emoji: "🏗️",
      lessons: [
        { id: "adv-struct-1", label: "Passive and causative", emoji: "🔄", themes: ["passive-voice", "causative"] },
        { id: "adv-struct-2", label: "Relative and participle clauses", emoji: "🔗", themes: ["relative-clauses", "participle-clauses"] },
        { id: "adv-struct-3", label: "Conditionals", emoji: "🔀", themes: ["conditionals", "mixed-conditionals"] },
        { id: "adv-struct-4", label: "Gerunds and verb patterns", emoji: "🎯", themes: ["gerunds-infinitives", "verb-patterns"] },
      ],
    },
    {
      id: "adv-precision", label: "Precision", emoji: "⚖️",
      lessons: [
        { id: "adv-prec-1", label: "Articles and uncountable nouns", emoji: "📌", themes: ["articles", "countable-uncountable"] },
        { id: "adv-prec-2", label: "Quantifiers and determiners", emoji: "🔢", themes: ["quantifiers", "determiners"] },
        { id: "adv-prec-3", label: "Comparisons", emoji: "📈", themes: ["comparatives", "double-comparatives"] },
        { id: "adv-prec-4", label: "Word order and agreement", emoji: "🔤", themes: ["adverb-order", "agreement"] },
      ],
    },
    {
      id: "adv-nuance", label: "Nuance and linking", emoji: "🧭",
      lessons: [
        { id: "adv-nuance-1", label: "Modals: deduction and obligation", emoji: "🕵️", themes: ["modals-deduction", "obligation-permission"] },
        { id: "adv-nuance-2", label: "Contrast and purpose", emoji: "🪢", themes: ["linking-contrast", "purpose-result"] },
        { id: "adv-nuance-3", label: "Intensity and question tags", emoji: "📏", themes: ["so-such-enough", "question-tags"] },
      ],
    },
    {
      id: "adv-words", label: "Words and form", emoji: "🔌",
      lessons: [
        { id: "adv-words-1", label: "Phrasal and prepositional verbs", emoji: "🧲", themes: ["phrasal-verbs", "prepositional-verbs"] },
        { id: "adv-words-2", label: "Tricky prepositions and spelling", emoji: "✒️", themes: ["prepositions-advanced", "spelling-rules"] },
      ],
    },
  ],

  expert: [
    {
      id: "exp-idioms", label: "Expressions", emoji: "🎭",
      lessons: [
        { id: "exp-idioms-1", label: "Everyday and work idioms", emoji: "💼", themes: ["idioms", "idioms-work"] },
        { id: "exp-idioms-2", label: "Nature and body idioms", emoji: "🌦️", themes: ["idioms-nature", "idioms-body"] },
        { id: "exp-idioms-3", label: "Money and time idioms", emoji: "💰", themes: ["idioms-money", "idioms-time"] },
        { id: "exp-idioms-4", label: "Proverbs and word pairs", emoji: "📜", themes: ["proverbs", "binomials"] },
      ],
    },
    {
      id: "exp-traps", label: "Traps", emoji: "⚠️",
      lessons: [
        { id: "exp-traps-1", label: "Confusable words and false friends", emoji: "🪞", themes: ["confusables", "false-friends-ro"] },
        { id: "exp-traps-2", label: "Common mistakes and sound-alikes", emoji: "🔊", themes: ["commonly-misused", "sound-alikes"] },
        { id: "exp-traps-3", label: "Phrasal verbs: word order", emoji: "🔀", themes: ["phrasal-verbs-advanced", "phrasal-separable"] },
        { id: "exp-traps-4", label: "Quantity and tense nuances", emoji: "🥄", themes: ["quantifier-nuance", "tense-nuance"] },
      ],
    },
    {
      id: "exp-style", label: "Advanced style", emoji: "✍️",
      lessons: [
        { id: "exp-style-1", label: "Inversion and cleft sentences", emoji: "🔦", themes: ["inversion", "cleft-sentences"] },
        { id: "exp-style-2", label: "Unreal past and modal nuance", emoji: "🌙", themes: ["unreal-past", "nuance-modals"] },
        { id: "exp-style-3", label: "Ellipsis and emphasis", emoji: "➖", themes: ["ellipsis", "emphasis-adverbs"] },
        { id: "exp-style-4", label: "Paraphrase and nominalisation", emoji: "🏛️", themes: ["paraphrase", "nominalisation"] },
      ],
    },
    {
      id: "exp-register", label: "Register", emoji: "🎩",
      lessons: [
        { id: "exp-reg-1", label: "Formal and informal", emoji: "✉️", themes: ["register", "formal-writing"] },
        { id: "exp-reg-2", label: "Hedging and formal verbs", emoji: "🎓", themes: ["hedging", "academic-verbs"] },
        { id: "exp-reg-3", label: "Connotation and discourse markers", emoji: "🎨", themes: ["connotation", "discourse-markers"] },
      ],
    },
    {
      id: "exp-words", label: "Words", emoji: "🧲",
      lessons: [
        { id: "exp-words-1", label: "Collocations and delexical verbs", emoji: "🧲", themes: ["collocations", "delexical-verbs"] },
        { id: "exp-words-2", label: "Word formation and connectors", emoji: "🧩", themes: ["word-formation", "advanced-connectors"] },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// TEEN tier (14-18): its own bank (js/grammar-teen.js), written for teenagers
// at B1-B2 with exam grammar, Use of English, teen topics and Romanian traps.
// 51 themes, three per lesson (24 questions → 50 exercises), 17 lessons. Lesson ids are new
// (the old teen-l1…l17 bundled the Advanced+Expert banks), so saved teen
// progress goes through the usual migration into legacyCompleted.
// ---------------------------------------------------------------------------
TIER_CATEGORIES.teen = [
  {
    id: "teen-tenses", label: "Tenses in context", emoji: "⏳",
    lessons: [
      { id: "teen-tenses-1", label: "Present perfect", emoji: "⏱️", themes: ["t-perfect-past", "t-for-since-yet", "t-perfect-continuous"] },
      { id: "teen-tenses-2", label: "The future", emoji: "🔮", themes: ["t-future-forms", "t-time-clauses", "t-verb-patterns"] },
      { id: "teen-tenses-3", label: "Telling stories in the past", emoji: "⏪", themes: ["t-past-continuous", "t-past-perfect", "t-used-to"] },
      { id: "teen-tenses-4", label: "Modal verbs", emoji: "🕵️", themes: ["t-modals-obligation", "t-modals-deduction", "t-modals-past"] },
    ],
  },
  {
    id: "teen-structures", label: "Exam structures", emoji: "🏗️",
    lessons: [
      { id: "teen-struct-1", label: "Conditionals and wishes", emoji: "🔁", themes: ["t-conditionals-12", "t-conditionals-3", "t-wish"] },
      { id: "teen-struct-2", label: "Passive and reported speech", emoji: "📰", themes: ["t-passive", "t-reported-speech", "t-indirect-questions"] },
      { id: "teen-struct-3", label: "Relative clauses and linking", emoji: "🔗", themes: ["t-relatives", "t-contrast", "t-purpose-result"] },
      { id: "teen-struct-4", label: "Verb patterns and comparisons", emoji: "📊", themes: ["t-gerund-infinitive", "t-causative", "t-comparatives"] },
    ],
  },
  {
    id: "teen-use-of-english", label: "Use of English", emoji: "🧩",
    lessons: [
      { id: "teen-uoe-1", label: "Word formation", emoji: "🧩", themes: ["t-wf-nouns", "t-wf-adjectives", "t-wf-verbs-adverbs"] },
      { id: "teen-uoe-2", label: "Collocations and phrasal verbs", emoji: "🧲", themes: ["t-collocations", "t-phrasal", "t-dependent-prep"] },
      { id: "teen-uoe-3", label: "Writing for exams", emoji: "📝", themes: ["t-transformations", "t-linkers-essay", "t-emails"] },
      { id: "teen-uoe-4", label: "Phrasal verbs and idioms", emoji: "💡", themes: ["t-phrasal-2", "t-idioms", "t-confusables"] },
    ],
  },
  {
    id: "teen-topics", label: "Topics teens talk about", emoji: "💬",
    lessons: [
      { id: "teen-topics-1", label: "Online life", emoji: "📱", themes: ["t-social-media", "t-tech-gaming", "t-opinions"] },
      { id: "teen-topics-2", label: "The world and the future", emoji: "🌍", themes: ["t-environment", "t-careers", "t-money"] },
      { id: "teen-topics-3", label: "Health, sport and travel", emoji: "⚽", themes: ["t-health", "t-sport", "t-travel"] },
    ],
  },
  {
    id: "teen-traps", label: "Romanian traps", emoji: "🎭",
    lessons: [
      { id: "teen-traps-1", label: "Mistakes Romanians make", emoji: "🎭", themes: ["t-false-friends", "t-articles", "t-word-order"] },
      { id: "teen-traps-2", label: "More Romanian traps", emoji: "🗯️", themes: ["t-ro-verbs", "t-ro-tenses", "t-quantifiers"] },
    ],
  },
];

// ---------------------------------------------------------------------------
// Lazy load of the Advanced/Expert extra question banks
// ---------------------------------------------------------------------------
// The base banks above cover only a handful of grammar themes; the full
// Advanced/Expert content lives in grammar-extra.js + grammar-extra2.js and the
// Teen bank in grammar-teen.js. This imports them once (idempotent,
// concurrency-safe via a cached promise) and swaps them into BANKS. A
// grammar-tier flow awaits this before resolving a grammar lesson's items.
let extrasPromise = null;
export function ensureGrammarExtras() {
  if (!extrasPromise) {
    extrasPromise = Promise.all([
      import("./grammar-extra.js"),
      import("./grammar-extra2.js"),
      import("./grammar-teen.js"),
    ]).then(([extra, extra2, teen]) => {
      ADVANCED_ALL = [...ADVANCED_LESSONS, ...extra.ADVANCED_EXTRA, ...extra2.ADVANCED_EXTRA2];
      EXPERT_ALL = [...EXPERT_LESSONS, ...extra.EXPERT_EXTRA, ...extra2.EXPERT_EXTRA2];
      BANKS.advanced = ADVANCED_ALL;
      BANKS.expert = EXPERT_ALL;
      BANKS.teen = teen.TEEN_LESSONS;
    });
  }
  return extrasPromise;
}

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------

export function getCategories(tier) {
  // School-year grades (g3, g5 …) build their menu from js/school.js.
  if (isSchoolTier(tier)) return schoolCategories(tier);
  return TIER_CATEGORIES[tier] || [];
}

// Flat list of every lesson in a tier, in menu order.
export function getStructuredLessons(tier) {
  return getCategories(tier).flatMap((c) => c.lessons.map((l) => ({ ...l, categoryId: c.id })));
}

function themeItems(tier, themeId) {
  const theme = BANKS[tier].find((t) => t.id === themeId);
  if (!theme) throw new Error(`Unknown ${tier} theme: ${themeId}`);
  return theme[ITEMS_FIELD[tier]];
}

// Returns a lesson in the SAME shape the tier's renderers already expect
// (words / sentences / questions), so nothing downstream needed changing.
export function getStructuredLesson(tier, lessonId) {
  if (isSchoolTier(tier)) return getSchoolLesson(tier, lessonId);
  const lesson = getStructuredLessons(tier).find((l) => l.id === lessonId);
  if (!lesson) throw new Error(`Unknown ${tier} lesson: ${lessonId}`);
  const items = lesson.themes.flatMap((t) => themeItems(tier, t));
  return { id: lesson.id, label: lesson.label, emoji: lesson.emoji, [ITEMS_FIELD[tier]]: items };
}

export function lessonItems(tier, lesson) {
  return lesson[ITEMS_FIELD[tier]] || [];
}

// ---------------------------------------------------------------------------
// Queue building — always exactly EXERCISES_PER_LESSON
// ---------------------------------------------------------------------------

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Cycles types over items: pass 0 drills every item with the first type, pass 1
// with the second, and so on until the target is reached. With 24 words that is
// 24 + 24 + 2 = 50, so a word is practised two or three different ways — the
// point of a longer lesson, rather than the same drill repeated.
//
// When a bank is smaller than the target and its tier has only one exercise
// type (the grammar tiers), items necessarily repeat; that is the intended
// fallback, not an oversight.
function buildCyclingQueue(items, types, makeQuestion, target = EXERCISES_PER_LESSON) {
  const queue = [];
  const pool = shuffle(items);
  for (let pass = 0; queue.length < target; pass++) {
    const type = types[pass % types.length];
    for (const item of pool) {
      if (queue.length >= target) break;
      queue.push(makeQuestion(item, type));
    }
  }
  return shuffle(queue);
}

export function buildFiftyWordQueue(lesson, allWords) {
  return buildCyclingQueue(lesson.words, CYCLE_TYPES.beginner, (word, type) =>
    buildWordQuestion(word, allWords, type)
  );
}

export function buildFiftySentenceQueue(lesson) {
  return buildCyclingQueue(lesson.sentences, CYCLE_TYPES.intermediate, (sentence, type) =>
    buildSentenceQuestion(sentence, type)
  );
}

export function buildFiftyGrammarQueue(lesson) {
  // The whole lesson's questions are the distractor pool for "why" exercises,
  // so the wrong explanations are always about related grammar.
  const pool = lesson.questions;
  return buildCyclingQueue(pool, CYCLE_TYPES.advanced, (mcq, type) =>
    buildGrammarQuestion(mcq, type, pool)
  );
}

// ---------------------------------------------------------------------------
// Migration from the old one-theme-per-lesson structure
// ---------------------------------------------------------------------------

// Old saved progress is keyed by THEME id ("animals", "family", …); the new
// lessons have their own ids, so without this a child who finished everything
// would open the app to an empty progress bar and have to redo it all.
//
// A new lesson counts as done when every theme inside it was done before —
// nothing is credited that wasn't actually completed.
export function migrateCompletions(tier, oldCompleted) {
  if (!oldCompleted) return { completed: {}, migrated: 0 };
  const completed = {};
  let migrated = 0;
  for (const lesson of getStructuredLessons(tier)) {
    if (lesson.themes.every((t) => oldCompleted[t])) {
      completed[lesson.id] = oldCompleted[lesson.themes[0]];
      migrated++;
    }
  }
  return { completed, migrated };
}

// True when a bucket still holds pre-restructure keys (theme ids rather than
// lesson ids), which is what triggers the one-time migration.
export function needsMigration(tier, completed) {
  if (!completed || isSchoolTier(tier)) return false;
  const lessonIds = new Set(getStructuredLessons(tier).map((l) => l.id));
  return Object.keys(completed).some((key) => !lessonIds.has(key));
}

export function totalLessons(tier) {
  if (isSchoolTier(tier)) return schoolLessonTotal();
  return getStructuredLessons(tier).length;
}
