import { saveState, saveRecapToDrive } from "./drive.js";
import { publishProgressDoc } from "./progress-doc.js";
import { parentEmailsForEmail } from "./my-family.js";
import {
  getCategories,
  getStructuredLesson,
  buildFiftyWordQueue,
  buildFiftySentenceQueue,
  buildFiftyGrammarQueue,
  migrateCompletions,
  needsMigration,
  EXERCISES_PER_LESSON,
  ensureGrammarExtras,
  GRAMMAR_TIERS,
} from "./lesson-structure.js";
import { syncProgress, fetchPendingResets } from "./worker-client.js";
import { updateGamificationAfterLesson, BADGES, badgeLabel } from "./gamification.js";
import {
  computeRewards,
  gamificationWithRewards,
  loadFamilyRewards,
  perLessonPhrase,
  earnedPhrase,
  bonusPhrase,
} from "./rewards.js";
import {
  recordTurnForParentSync,
  todayLocalDateString,
  KIDS_VOICE_OPTIONS,
  MASCOT_VOICES,
  MASCOT_NAMES,
  getMascotPreference,
  setMascotPreference,
} from "./chat.js";
import { createMascot } from "./mascot.js";
import { speak, recognizeOnce, isSpeechInputAvailable, learnerVoiceKey } from "./voice.js";
import { renderDidYouKnow } from "./lessons-didyouknow.js";
import { renderActivityChart } from "./activity-chart.js";
import { iconSvg } from "./icons.js";
import {
  canStartLesson, registerLessonStart, newLessonsLeftToday, scheduleAfterAttempt,
  isReviewDue, dueReviews, passMark, NEW_PER_DAY,
} from "./pacing.js";
import { t, profileTagLabel } from "./i18n.js";
import { isSchoolTier, schoolStateKey, schoolWordPool, ensureSchoolGrade, currentWeek } from "./school.js";
import {
  LESSONS,
  getLesson,
  buildExerciseQueue,
  QUESTION_STEM_LINES,
  SENTENCE_LESSONS,
  getSentenceLesson,
  buildSentenceExerciseQueue,
  SENTENCE_QUESTION_STEM_LINES,
  getRandomLine,
  CORRECT_REACTION_LINES,
  INCORRECT_REACTION_LINES,
  LESSON_MENU_INTRO_LINES,
  getLessonCompleteLine,
  ALL_BEGINNER_WORDS,
  BEGINNER_EXERCISE_TYPES,
  buildWordQuestion,
  ALL_INTERMEDIATE_SENTENCES,
  INTERMEDIATE_EXERCISE_TYPES,
  buildSentenceQuestion,
} from "./lessons-client.js";
import {
  buildDailyItems,
  recordAnswer,
  getEntry,
  srsStats,
  exerciseTypeForLevel,
} from "./srs.js";
import {
  ADVANCED_LESSONS,
  EXPERT_LESSONS,
  getAdvancedLesson,
  getExpertLesson,
  buildGrammarExerciseQueue,
  GRAMMAR_STEM_LINES,
} from "./grammar-client.js";
// The "Did you know?" feature (its own view state + the lazy-loaded ~840-line
// fact bank) lives in js/lessons-didyouknow.js; showDidYouKnow() below just
// switches the view in and calls renderDidYouKnow() to fill it.

const MASCOT_AVATARS = {
  Bobo: { emoji: "🦫", img: "assets/socatei/bobo-face.png" },
  Fizz: { emoji: "🐿️", img: "assets/socatei/fizz-face.png" },
  Sushi: { emoji: "🐱", img: "assets/socatei/sushi-face.png" },
  Maki: { emoji: "🐈‍⬛", img: "assets/mascot/maki-chip.webp" },
  Otto: { emoji: "🦦", img: "assets/mascot/otto-chip.webp" },
  Rex: { emoji: "🐰", img: "assets/mascot/rex-chip.webp" },
  Spike: { emoji: "🦔", img: "assets/mascot/spike-chip.webp" },
};

// Lesson teachers: the three Socatei plus four more. Since v119 all seven can
// also be picked in chat (the guests' personas live in the Worker).
const LESSON_MASCOT_NAMES = [...MASCOT_NAMES, "Maki", "Otto", "Rex", "Spike"];

// Voices for the lesson-only teachers: each has its own Worker voice key
// (js/worker-client.js falls back to an existing voice until the Worker maps
// it); pitch/rate keep them distinct on the browser-speech fallback.
const LESSON_MASCOT_VOICES = {
  ...MASCOT_VOICES,
  Maki: { pitch: 1.3, rate: 1.0, voice: "maki" },
  Otto: { pitch: 1.05, rate: 0.95, voice: "otto" },
  Rex: { pitch: 1.4, rate: 1.15, voice: "rex" },
  Spike: { pitch: 1.1, rate: 1.05, voice: "spike" },
};

// One entry per contentTier — the only place that needs to grow when a new
// tier's lesson content ships.
const TIER_CONFIG = {
  beginner: {
    getLessonFn: (id) => getStructuredLesson("beginner", id),
    buildQueue: (lesson) => buildFiftyWordQueue(lesson, ALL_BEGINNER_WORDS),
    stemLines: QUESTION_STEM_LINES,
    stateKey: "lessons",
    masteryField: "wordsEverCorrect", // unchanged field name — matches existing saved Beginner data
    maxScore: () => EXERCISES_PER_LESSON,
    // Daily-practice (spaced repetition) support: the whole-tier item pool and
    // the exercise types a single item can be drilled with.
    pool: ALL_BEGINNER_WORDS,
    exerciseTypes: BEGINNER_EXERCISE_TYPES,
    itemLabel: (w) => w.en,
    buildQuestion: (item, pool, type) => buildWordQuestion(item, pool, type),
  },
  intermediate: {
    getLessonFn: (id) => getStructuredLesson("intermediate", id),
    buildQueue: buildFiftySentenceQueue,
    stemLines: SENTENCE_QUESTION_STEM_LINES,
    stateKey: "lessonsIntermediate",
    masteryField: "itemsEverCorrect",
    maxScore: () => EXERCISES_PER_LESSON,
    pool: ALL_INTERMEDIATE_SENTENCES,
    exerciseTypes: INTERMEDIATE_EXERCISE_TYPES,
    itemLabel: (s) => s.en,
    buildQuestion: (item, pool, type) => buildSentenceQuestion(item, type),
  },
  advanced: {
    getLessonFn: (id) => getStructuredLesson("advanced", id),
    buildQueue: buildFiftyGrammarQueue,
    stemLines: GRAMMAR_STEM_LINES,
    stateKey: "lessonsAdvanced",
    masteryField: "itemsEverCorrect",
    maxScore: () => EXERCISES_PER_LESSON,
  },
  expert: {
    getLessonFn: (id) => getStructuredLesson("expert", id),
    buildQueue: buildFiftyGrammarQueue,
    stemLines: GRAMMAR_STEM_LINES,
    stateKey: "lessonsExpert",
    masteryField: "itemsEverCorrect",
    maxScore: () => EXERCISES_PER_LESSON,
  },
  // Teen (14-18): its own exam-focused bank (js/grammar-teen.js), 17 lessons.
  teen: {
    getLessonFn: (id) => getStructuredLesson("teen", id),
    buildQueue: buildFiftyGrammarQueue,
    stemLines: GRAMMAR_STEM_LINES,
    stateKey: "lessonsTeen",
    masteryField: "itemsEverCorrect",
    maxScore: () => EXERCISES_PER_LESSON,
  },
};

// School-year grades (g3, g5 …): one config per grade, built on first use.
// A unit's "words" lesson runs on the Playroom engine, its "use" lesson on the
// Adventure engine, so both kinds of question live in one module.
const schoolConfigs = {};
function schoolTierConfig(tierName) {
  if (!schoolConfigs[tierName]) {
    schoolConfigs[tierName] = {
      getLessonFn: (id) => getStructuredLesson(tierName, id),
      buildQueue: (lesson) =>
        lesson.words ? buildFiftyWordQueue(lesson, schoolWordPool(tierName, lesson.unit)) : buildFiftySentenceQueue(lesson),
      stemLines: { ...QUESTION_STEM_LINES, ...SENTENCE_QUESTION_STEM_LINES },
      stateKey: schoolStateKey(tierName),
      masteryField: "itemsEverCorrect",
      maxScore: () => EXERCISES_PER_LESSON,
      // Daily practice: only words from units the calendar has opened.
      get pool() {
        const school = session && session.profile.school;
        return schoolWordPool(tierName, school ? currentWeek(school.startDate) : Infinity);
      },
      exerciseTypes: BEGINNER_EXERCISE_TYPES,
      itemLabel: (w) => w.en,
      buildQuestion: (item, pool, type) => buildWordQuestion(item, pool, type),
    };
  }
  return schoolConfigs[tierName];
}

function tierConfigFor(tierName) {
  if (isSchoolTier(tierName)) return schoolTierConfig(tierName);
  return TIER_CONFIG[tierName];
}

// School year: a unit opens in its own week, counted from the start date the
// parent set. Units of later weeks stay visible but locked.
function weekLocked(lesson) {
  if (!lesson || !lesson.week || !session.profile.school) return false;
  return lesson.week > currentWeek(session.profile.school.startDate);
}

let session = null; // { accessToken, userEmail, displayName, fileId, state, profile }
let onJustChatCallback = null;
let onChatAboutItCallback = null;
let listenersInitialized = false;

let currentQueue = [];
let currentIndex = 0;
let currentScore = 0;
let currentLesson = null;

// A 50-question lesson is delivered in parts of this many questions: after each
// part the child gets a checkpoint (push on, or stop and resume here later).
const PART_SIZE = 10;
let isDailyPractice = false; // true while running a spaced-repetition session

// On-demand Romanian hint (a learning aid for a stuck learner). Only offered on
// exercise types where the prompt is English and showing the item's Romanian
// does NOT give away the answer: en-ro (the answer IS the Romanian),
// translation/spell (Romanian already shown as the prompt), listen/listen-
// sentence (pure recognition) and the grammar types (no `ro`) are excluded.
const RO_HINT_TYPES = new Set(["picture", "say", "fill-blank", "picture-sentence", "say-sentence", "unscramble"]);
let roHintAuto = false; // once the learner reveals one hint, auto-reveal for the rest of the session

function el(id) {
  return document.getElementById(id);
}

function currentTierConfig() {
  return tierConfigFor(session.profile.contentTier);
}

// Progress saved before the restructure is keyed by THEME id; the new lessons
// have their own ids. Without this, a child who had finished everything would
// open the app to an empty path and be asked to redo all of it.
//
// A new lesson is credited only when every theme inside it was already done, so
// nothing is granted that wasn't earned. The old record is kept under
// `legacyCompleted` — it is what the pre-restructure screen time was paid on,
// and throwing it away would make the history unauditable.
function applyStructureMigration() {
  const tierName = session.profile.contentTier;
  const config = tierConfigFor(tierName);
  if (!config) return; // adult profile — no lesson tier

  const bucket = session.state[config.stateKey];
  if (!bucket || !bucket.completed || !needsMigration(tierName, bucket.completed)) return;

  const { completed, migrated } = migrateCompletions(tierName, bucket.completed);
  const previousCount = Object.keys(bucket.completed).length;
  bucket.legacyCompleted = bucket.completed;
  bucket.legacyLessonCount = previousCount;
  bucket.completed = completed;

  saveState(session.accessToken, session.fileId, session.state).catch((err) =>
    console.warn("Could not save the restructured progress:", err)
  );
  console.info(
    `[lessons] ${tierName}: ${previousCount} old lessons → ${migrated} new lessons of ${EXERCISES_PER_LESSON} exercises`
  );
}

function currentStateBucket() {
  return session.state[currentTierConfig().stateKey];
}

// ---- Resume a half-finished lesson ----
// A 50-question lesson can be spread over an hour or a day. Leaving the exercise
// (to the menu, to chat, or by closing the app) remembers exactly where the
// child was — the WHOLE built queue is stored, not just the index, so the same
// questions and the same shuffled options come back (a rebuild would reshuffle
// everything and effectively restart). Kept per lesson id, and cleared the
// moment that lesson is finished. Daily practice is excluded (it is a throwaway
// spaced-repetition session; every answer already updates the schedule).
function stashLessonProgress(nextIndex) {
  if (isDailyPractice || !currentLesson) return;
  if (nextIndex >= currentQueue.length) return; // nothing left to resume
  const bucket = currentStateBucket();
  if (!bucket) return;
  if (!bucket.inProgress) bucket.inProgress = {};
  bucket.inProgress[currentLesson.id] = {
    queue: currentQueue,
    index: nextIndex,
    score: currentScore,
    savedAt: new Date().toISOString(),
  };

  // Each stored queue is a few KB; cap how many paused lessons we keep so the
  // Drive file can't grow without bound. Drop the least-recently-saved ones.
  const MAX_PAUSED = 12;
  const ids = Object.keys(bucket.inProgress);
  if (ids.length > MAX_PAUSED) {
    ids
      .sort((a, b) => (bucket.inProgress[a].savedAt < bucket.inProgress[b].savedAt ? -1 : 1))
      .slice(0, ids.length - MAX_PAUSED)
      .forEach((id) => delete bucket.inProgress[id]);
  }
}

function clearLessonProgress(lessonId) {
  const bucket = currentStateBucket();
  if (bucket && bucket.inProgress) delete bucket.inProgress[lessonId];
}

// A stored session is only worth resuming if it has real, mid-way progress that
// still fits the current queue length.
function resumableProgress(lessonId) {
  const bucket = currentStateBucket();
  const saved = bucket && bucket.inProgress && bucket.inProgress[lessonId];
  if (!saved || !Array.isArray(saved.queue) || saved.queue.length === 0) return null;
  if (!(saved.index > 0 && saved.index < saved.queue.length)) return null;
  return saved;
}

function persistState() {
  if (!session) return;
  saveState(session.accessToken, session.fileId, session.state).catch((err) =>
    console.warn("Could not save lesson progress:", err)
  );
}

// The resume point must live in DRIVE, not just memory: re-entering a level
// re-fetches the state file from scratch (see app.js loadSession), so an
// in-memory-only snapshot is lost the moment the child leaves the tier. So we
// write to Drive as the lesson goes — lightly throttled so fast tapping doesn't
// spam the API — and flush immediately on any leave/close.
let persistTimer = null;
let lastPersistAt = 0;
const PERSIST_GAP_MS = 1500;

function persistStateSoon() {
  if (!session || persistTimer) return;
  const now = Date.now();
  const wait = Math.max(0, PERSIST_GAP_MS - (now - lastPersistAt));
  persistTimer = setTimeout(() => {
    persistTimer = null;
    lastPersistAt = Date.now();
    persistState();
  }, wait);
}

// Force the resume point to Drive right now (leaving to the menu / levels /
// chat, or the app being backgrounded or closed). No-op unless a lesson is
// actually paused mid-way, so it is safe to call from any navigation.
export function flushLessonProgress() {
  if (isDailyPractice || !currentLesson) return;
  if (!resumableProgress(currentLesson.id)) return;
  if (persistTimer) { clearTimeout(persistTimer); persistTimer = null; }
  lastPersistAt = Date.now();
  persistState();
}

// Applies any lesson resets a parent queued (see worker/src/resets.js). Called
// once at session load, before any screen renders, so a parent's reset is
// already in effect when the child opens that module. Each op is applied at most
// once (its id is remembered per state file in `resetsApplied`); afterwards the
// child re-completes the lessons normally. Only lesson STATE is cleared
// (completed + resume point) — points, streak, badges and word mastery stay.
export async function applyPendingResets(session) {
  if (!session || !session.profile) return false;
  const tier = tierConfigFor(session.profile.contentTier);
  if (!tier) return false; // adult profile — no lesson tier
  const bucket = session.state[tier.stateKey];
  if (!bucket) return false;

  let ops;
  try {
    ops = (await fetchPendingResets()).ops || [];
  } catch {
    return false; // best-effort — never block a child from practising
  }
  if (!ops.length) return false;

  if (!Array.isArray(session.state.resetsApplied)) session.state.resetsApplied = [];
  const applied = new Set(session.state.resetsApplied);
  let changed = false;

  for (const op of ops) {
    if (op.profileId !== session.profile.id) continue; // this file is one module
    if (applied.has(op.id)) continue;
    if (op.all) {
      bucket.completed = {};
      if (bucket.inProgress) bucket.inProgress = {};
    } else if (Array.isArray(op.lessonIds)) {
      for (const lid of op.lessonIds) {
        if (bucket.completed) delete bucket.completed[lid];
        if (bucket.inProgress) delete bucket.inProgress[lid];
      }
    }
    session.state.resetsApplied.push(op.id);
    applied.add(op.id);
    changed = true;
  }

  if (changed) await saveState(session.accessToken, session.fileId, session.state);
  return changed;
}

// A stable identifying label per exercise item (word, sentence, or grammar
// question), used for scoring/mastery tracking and parent-transcript lines —
// several question *types* can test the same item, so mastery is tracked per
// item, not per question instance.
function getItemLabel(question) {
  if (question.word) return question.word.en;
  if (question.sentence) return question.sentence.en;
  return question.mcq.q;
}

function getSpokenAnswer(question) {
  if (question.word) return question.word.en;
  if (question.sentence) return question.sentence.en;
  // grammar-recall is answered with tiles and carries no options; every other
  // grammar type marks its correct option.
  if (question.mcq && !question.options.length) return question.mcq.options[question.mcq.correct];
  const correct = question.options.find((o) => o.isCorrect);
  return correct ? correct.value : "";
}

// Romanian meaning of the tested item — the word/sentence banks already
// carry `ro` for every entry; grammar questions have none (returns null).
function getItemTranslation(question) {
  if (question.word) return question.word.ro;
  if (question.sentence) return question.sentence.ro;
  return null;
}

function questionTypeLabel(type) {
  switch (type) {
    case "picture": return "Picture match";
    case "listen": return "Listening";
    case "listen-sentence": return "Listening (sentence)";
    case "en-ro": return "English → Romanian";
    case "say": return "Pronunciation";
    case "say-sentence": return "Pronunciation (sentence)";
    case "spell": return "Spelling";
    case "translation": return "Translation match";
    case "fill-blank": return "Fill-in-the-blank";
    case "unscramble": return "Word order";
    case "picture-sentence": return "Picture-sentence match";
    case "grammar-mcq": return "Grammar challenge";
    case "grammar-fix": return "Spot the mistake";
    case "grammar-why": return "Why it works";
    case "grammar-recall": return "Build the answer";
    default: return "Answered";
  }
}

// Mascots that have a full set of animated poses (assets/mascot/<file>-<state>.webp).
// Where one of them is the speaker, the static portrait is swapped for the live,
// animated character (any name without poses keeps its static portrait).
const LIVE_MASCOTS = {
  Bobo: "bobo", Fizz: "fizz", Sushi: "sushi",
  // Poses ready for the other Socatei, should they join the lessons later.
  Maki: "maki", Otto: "otto", Rex: "rex", Spike: "spike",
};
const liveMascots = new Map(); // portrait <img> -> { host, mascot }

// Returns the live mascot standing in for this portrait, or null when the
// named character has no animated poses (the portrait is shown as before).
function syncLiveMascot(imgEl, name) {
  const file = LIVE_MASCOTS[name];
  let slot = liveMascots.get(imgEl);
  if (!file) {
    if (slot) slot.host.hidden = true;
    imgEl.classList.remove("mascot-avatar--live");
    return null;
  }
  // The host was built for another character: rebuild it for this one.
  if (slot && slot.file !== file) {
    slot.mascot.destroy();
    slot.host.remove();
    liveMascots.delete(imgEl);
    slot = null;
  }
  if (!slot) {
    const host = document.createElement("div");
    host.className = "mascot-live" + (imgEl.classList.contains("mascot-avatar--big") ? " mascot-live--big" : "");
    // Inserted before the portrait so "img[hidden] + caption" in CSS still works.
    imgEl.before(host);
    // Taps keep doing what a tap on the portrait does (e.g. replay the question).
    host.addEventListener("click", (e) => imgEl.onclick && imgEl.onclick(e));
    slot = { host, file, mascot: createMascot(host, { name: file, label: name }) };
    liveMascots.set(imgEl, slot);
  }
  slot.host.hidden = false;
  imgEl.classList.add("mascot-avatar--live");
  return slot.mascot;
}

function setMascotAvatar(imgEl, name) {
  const live = syncLiveMascot(imgEl, name);
  const avatar = MASCOT_AVATARS[name];
  imgEl.src = avatar.img;
  imgEl.alt = name;
  // data-mascot drives the per-character face crop in CSS (Bobo's face is at
  // the top of his artwork, Fizz's is mid-image below his huge curled tail).
  imgEl.dataset.mascot = name;
  // Visible name caption under the portrait, when the avatar sits in a
  // .mascot-figure wrapper (all four lesson-screen avatars do).
  const caption = imgEl.parentElement && imgEl.parentElement.querySelector(".mascot-avatar-name");
  if (caption) caption.textContent = name;
  imgEl.onerror = function () {
    const fallback = document.createElement("span");
    fallback.className = "mascot-avatar mascot-avatar--emoji-fallback";
    fallback.textContent = avatar.emoji;
    this.replaceWith(fallback);
  };
  return live;
}

// Speaks a line in a mascot's voice while animating that mascot's portrait —
// the avatar gets a "talking" wiggle for exactly as long as the TTS runs.
function speakAsMascot(text, voiceOpts, avatarEl) {
  speak(text, {
    ...voiceOpts,
    onstart: () => avatarEl && avatarEl.classList.add("mascot-talking"),
    onend: () => avatarEl && avatarEl.classList.remove("mascot-talking"),
  });
}

// Which mascot leads (asks the current question): a single-mascot preference
// always uses that one; "both" rotates through all of them by question index so
// the child actually sees each of them take turns asking, rather than one
// dominating and the others only showing up to react.
function activeMascotForAsking(questionIndex) {
  const pref = getMascotPreference();
  if (LESSON_MASCOT_NAMES.includes(pref)) return pref;
  return LESSON_MASCOT_NAMES[questionIndex % LESSON_MASCOT_NAMES.length];
}

// Which mascot reacts to an answer: with "both" (the default), Bobo
// celebrates correct answers and Fizz softens incorrect ones (their original
// personalities — Sushi leads questions instead, since her role is asking);
// picking a single mascot makes that one handle everything.
function activeMascotForReaction(wasCorrect) {
  const pref = getMascotPreference();
  if (LESSON_MASCOT_NAMES.includes(pref)) return pref;
  return wasCorrect ? "Bobo" : "Fizz";
}

function activeMascotForComplete() {
  const pref = getMascotPreference();
  return LESSON_MASCOT_NAMES.includes(pref) ? pref : "Fizz";
}

function updateLessonMascotSelectUi() {
  const preference = getMascotPreference();
  for (const pref of LESSON_MASCOT_NAMES) {
    el(`lesson-mascot-select-${pref.toLowerCase()}`).classList.toggle("mascot-select-btn--active", pref === preference);
  }
}

export async function initLessons({ accessToken, userEmail, displayName, fileId, state, profile, avatar, onJustChat, onChatAboutIt }) {
  session = { accessToken, userEmail, displayName, fileId, state, profile, avatar };
  roHintAuto = false; // a fresh lesson session starts by offering the hint, not auto-showing it
  // Advanced/Expert/Teen lessons live in the lazy-loaded grammar banks; pull
  // them in before anything reads the grammar structure (migration below, the
  // menu render, resolving a lesson's items). Beginner/Intermediate skip this
  // and never download the ~91 KB of grammar content.
  if (GRAMMAR_TIERS.has(profile.contentTier)) await ensureGrammarExtras();
  if (isSchoolTier(profile.contentTier)) {
    await ensureSchoolGrade(profile.contentTier);
    const key = schoolStateKey(profile.contentTier);
    if (!state[key]) state[key] = { lastLessonId: null, completed: {} };
  }
  applyStructureMigration();
  onJustChatCallback = onJustChat;
  onChatAboutItCallback = onChatAboutIt;

  el("lesson-user-name").textContent = displayName;
  el("lesson-profile-tag").textContent = profileTagLabel(profile);
  el("lesson-header-avatar").textContent = (displayName[0] || "?").toUpperCase();
  el("lesson-just-chat-btn").innerHTML = profile.features.mascots
    ? `${iconSvg("message-circle")} ${t("lesson.justChatMascots")}`
    : `${iconSvg("message-circle")} ${t("lesson.justChatPlain")}`;
  el("lesson-just-chat-btn").onclick = () => {
    if (onJustChatCallback) onJustChatCallback(null);
  };
  el("lesson-exit-btn").onclick = showMenu;
  el("lesson-back-to-menu-btn").onclick = showMenu;
  el("checkpoint-continue-btn").onclick = checkpointContinue;
  el("checkpoint-stop-btn").onclick = showMenu;
  el("lesson-stats-btn").onclick = showStats;
  el("lesson-stats-back-btn").innerHTML = `${iconSvg("arrow-left")} ${t("stats.back")}`;
  el("lesson-stats-back-btn").onclick = showMenu;

  // "Did you know?" — a fun-facts-about-Romania section, offered to the young
  // mascot tiers alongside their lessons. The back button returns to the menu.
  el("lesson-didyouknow-btn").onclick = showDidYouKnow;
  el("lesson-dyk-back-btn").innerHTML = `${iconSvg("arrow-left")} ${t("didYouKnow.back")}`;
  el("lesson-dyk-back-btn").onclick = showMenu;

  // Non-mascot tiers (Advanced/Expert) get a plain, grown-up presentation:
  // no mascot picker, no avatars anywhere on this screen.
  el("lesson-mascot-select-bar").hidden = !profile.features.mascots;

  if (!listenersInitialized) {
    listenersInitialized = true;
    for (const pref of LESSON_MASCOT_NAMES) {
      el(`lesson-mascot-select-${pref.toLowerCase()}`).addEventListener("click", () => {
        setMascotPreference(pref);
        updateLessonMascotSelectUi();
        // If the menu is the visible view, refresh its intro line/avatar
        // immediately; mid-exercise, the next question already picks up the
        // new preference on its own (see renderQuestion), so no refresh
        // needed there.
        if (!el("lesson-menu-view").hidden) showMenu();
      });
    }

    // Save the resume point when the app is backgrounded or closed (mobile
    // app-switch, tab close, reload), so a lesson paused mid-way survives even
    // if the child never taps back to the menu first. visibilitychange fires
    // reliably before the tab is frozen; pagehide is the belt-and-suspenders.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushLessonProgress();
    });
    window.addEventListener("pagehide", flushLessonProgress);
  }
  updateLessonMascotSelectUi();

  renderGamificationBar();
  showMenu();
}

function renderGamificationBar() {
  const g = session.state.gamification;
  el("lesson-gamification-points").innerHTML = `${iconSvg("star")} ${g.points}`;
  // Cumulative days practised (never resets) — gentle, not a breakable streak.
  el("lesson-gamification-streak").innerHTML = `${iconSvg("flame")} ${g.totalActiveDays || 0}`;
}

// The bottom tab bar shows on the adventure-path home, but hides during an
// active exercise and the celebration screen so those stay focused (matches
// the redesign mockup). The nav is a shared element parented into this screen
// by app.js, so toggling its `hidden` here is enough.
function setNavVisible(visible) {
  const nav = document.getElementById("app-nav");
  if (nav) nav.hidden = !visible;
}

// Local YYYY-MM-DD for a Date (matches gamification's date keys exactly, so
// the week strip lines up with the recorded practice days).
function localDateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// The "days practised" zone on the home screen: current run of days-in-a-row,
// a strip of the last 7 days (lit for each day practised), and the running
// totals. Shown for any learner profile with gamification.
function renderStreakCard() {
  const card = el("lesson-streak-card");
  // Guard: an older/cached index.html may not have this element yet. Bail out
  // quietly instead of throwing, which would break the whole lesson menu.
  if (!card) return;
  const g = session.state.gamification;
  if (!g || !session.profile.features.gamification) {
    card.hidden = true;
    return;
  }

  const practiced = new Set(g.practiceDays || []);
  const initials = ["D", "L", "Ma", "Mi", "J", "V", "S"]; // getDay(): 0=Sun..6=Sat
  const today = new Date();

  // Gentle daily-activity, NOT a Duolingo streak: the headline is the total
  // number of days practised (cumulative, it never resets), and the 7-day strip
  // simply shows which recent days were active. No "days in a row", no streak
  // loss, no guilt — missing a day costs nothing.
  let strip = "";
  let weekCount = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const done = practiced.has(localDateKey(d));
    if (done) weekCount += 1;
    const cls = `streak-day${done ? " streak-day--done" : ""}${i === 0 ? " streak-day--today" : ""}`;
    strip += `<div class="${cls}"><span class="streak-dot"></span><span class="streak-day-label">${initials[d.getDay()]}</span></div>`;
  }

  const totalDays = g.totalActiveDays || 0;
  const countLine = totalDays === 1 ? t("stats.streakCountOne") : t("stats.streakCount", { n: totalDays });
  card.innerHTML =
    `<div class="streak-head">` +
    `<span class="streak-flame">${iconSvg("flame")}</span>` +
    `<div class="streak-headtext">` +
    `<div class="streak-count">${countLine}</div>` +
    `<div class="streak-sub">${iconSvg("calendar")} ${t("stats.streakSub", { w: weekCount })}</div>` +
    `</div></div>` +
    `<div class="streak-week">${strip}</div>`;
  card.hidden = false;
}

// The daily-practice entry point: how many words are due for review today plus
// how many brand-new ones are waiting, and a button to start. This is what
// brings a child back day after day once the themed lessons are all played.
function renderDailyCard() {
  const card = el("lesson-daily-card");
  if (!card) return;
  const tier = currentTierConfig();
  if (!tier.pool) {
    card.hidden = true;
    return;
  }

  const contentTier = session.profile.contentTier;
  const labels = tier.pool.map(tier.itemLabel);
  const { due, fresh } = buildDailyItems(session.state, contentTier, labels, { maxDue: 14, maxNew: 6 });
  const sessionSize = due.length + fresh.length;

  // Once today's practice is done, the card locks until tomorrow — even if the
  // SRS could still surface new words — so "the daily practice" means one clear
  // session a day, not an endless grind.
  const doneToday = !!(session.state.dailyPractice && session.state.dailyPractice[contentTier] === todayLocalDateString());

  card.innerHTML = "";
  card.classList.toggle("daily-card--done", doneToday || !sessionSize);

  const title = document.createElement("p");
  title.className = "daily-card-title";
  title.innerHTML = `${iconSvg("target")} ${t("home.todayTitle")}`;
  card.appendChild(title);

  // The hero shows ONE number — how many items today — and a single Start
  // button. Every other count (mastery, per-module, streak) lives on the stats
  // screen so this screen has a single, unmistakable call to action.
  if (doneToday) {
    const line = document.createElement("p");
    line.className = "daily-card-line";
    line.innerHTML = `${iconSvg("circle-check")} ${t("home.doneToday")}`;
    card.appendChild(line);
  } else if (sessionSize) {
    const big = document.createElement("div");
    big.className = "daily-card-big";
    const num = document.createElement("span");
    num.className = "daily-card-num";
    num.textContent = String(sessionSize);
    const unit = document.createElement("span");
    unit.className = "daily-card-unit";
    unit.textContent = t("home.todayCountLabel");
    big.append(num, unit);
    card.appendChild(big);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-primary daily-card-btn";
    btn.innerHTML = `${iconSvg("arrow-right")} ${t("home.start")}`;
    btn.addEventListener("click", startDailyPractice);
    card.appendChild(btn);
  } else {
    const line = document.createElement("p");
    line.className = "daily-card-line";
    line.textContent = t("home.allDone");
    card.appendChild(line);
  }

  card.hidden = false;
}

// A compact "your progress" strip on the home screen (mockup: three stat tiles).
// Real data only — words mastered, lessons completed in this module, current
// streak. The full breakdown lives on the stats screen (the button below).
function renderHomeProgress() {
  const cont = el("home-progress");
  if (!cont) return;
  const tier = currentTierConfig();
  const bucket = currentStateBucket();
  const g = session.state.gamification || {};
  if (!tier.pool || !session.profile.features.gamification) {
    cont.hidden = true;
    return;
  }
  const labels = tier.pool.map(tier.itemLabel);
  const s = srsStats(session.state, session.profile.contentTier, labels);
  const lessonsDone = bucket && bucket.completed ? Object.keys(bucket.completed).length : 0;
  const activeDays = g.totalActiveDays || 0; // cumulative days practised, never resets

  const tile = (icon, num, label) =>
    `<div class="home-tile"><span class="home-tile-ico">${icon}</span>` +
    `<b class="home-tile-num">${num}</b><span class="home-tile-label">${label}</span></div>`;

  cont.innerHTML =
    `<p class="home-progress-heading">${t("home.progressHeading")}</p>` +
    `<div class="home-progress-tiles">` +
    tile(iconSvg("book-open"), s.mastered, t("home.tileWords")) +
    tile(iconSvg("circle-check"), lessonsDone, t("home.tileLessons")) +
    tile(iconSvg("flame"), activeDays, t("home.tileStreak")) +
    `</div>`;
  cont.hidden = false;
}

// The full-body sticker to show on the "continue" card: the child's own chosen
// avatar when it's a mascot, otherwise the sticker of whichever mascot leads
// their lessons (a single-mascot preference, or Bobo for "both").
function continueMascotSrc() {
  const av = session.avatar || "";
  if (/-sticker\.png$/.test(av)) return av;
  const pref = getMascotPreference();
  const name = LESSON_MASCOT_NAMES.includes(pref) ? pref : "Bobo";
  return `assets/socatei/${name.toLowerCase()}-sticker.png`;
}

// Which lesson the "continue" card points at: first a genuinely half-finished
// one (real resume point), else the first not-yet-completed lesson (a fresh
// start). Returns null when every lesson in the tier is done.
function findContinueLesson() {
  const bucket = currentStateBucket();
  if (!bucket) return null;
  const cats = getCategories(session.profile.contentTier);
  for (const category of cats) {
    for (const lesson of category.lessons) {
      const saved = resumableProgress(lesson.id);
      if (saved) {
        const pct = Math.round((saved.index / saved.queue.length) * 100);
        return { lesson, category, pct, resuming: true };
      }
    }
  }
  for (const category of cats) {
    const due = dueReviews(bucket, category.lessons);
    if (due.length) return { lesson: due[0], category, pct: 100, resuming: false, review: true };
  }
  for (const category of cats) {
    for (const lesson of category.lessons) {
      if (!bucket.completed[lesson.id]) {
        if (weekLocked(lesson)) return null; // this week's work is done
        if (!canStartLesson(bucket, lesson.id)) return null;
        return { lesson, category, pct: 0, resuming: false };
      }
    }
  }
  return null;
}

// The hero card of the redesigned dashboard: "continue where you left off",
// with the child's mascot and a one-tap jump straight back into the lesson.
function renderContinueCard() {
  const card = el("lesson-continue-card");
  if (!card) return;
  const tier = currentTierConfig();
  if (!tier.pool || !session.profile.features.mascots) {
    card.hidden = true;
    return;
  }
  const next = findContinueLesson();
  if (!next) {
    card.hidden = true;
    return;
  }
  const pctText = next.review ? t("pace.reviewDue")
    : next.resuming ? t("home.continuePct", { n: next.pct }) : t("home.continueFresh");
  const btnText = next.review ? t("pace.reviewBtn")
    : next.resuming ? t("home.continueBtn") : t("home.continueStartBtn");
  card.innerHTML =
    `<span class="continue-body">` +
    `<span class="continue-eyebrow">${t(next.review ? "pace.reviewEyebrow" : "home.continueEyebrow")}</span>` +
    `<strong class="continue-title">${next.lesson.label}</strong>` +
    `<span class="continue-sub">${next.category.label}</span>` +
    `<span class="continue-bar"><i style="width:${Math.max(6, next.pct)}%"></i></span>` +
    `<span class="continue-foot"><span class="continue-pct">${pctText}</span>` +
    `<span class="continue-cta">${btnText} ${iconSvg("arrow-right")}</span></span>` +
    `</span>` +
    `<img class="continue-mascot" src="${continueMascotSrc()}" alt="" ` +
    `onerror="this.style.display='none'">`;
  card.onclick = () => startLesson(next.lesson.id);
  card.hidden = false;
}

// A compact row of the child's most recent badges (mockup: "recent
// achievements"). Real unlocked badges only; hidden until the first one is won.
function renderAchievements() {
  const cont = el("lesson-achievements");
  if (!cont) return;
  const g = session.state.gamification || {};
  const earned = Array.isArray(g.badges) ? g.badges : [];
  if (!session.profile.features.gamification || earned.length === 0) {
    cont.hidden = true;
    return;
  }
  const byId = Object.fromEntries(BADGES.map((b) => [b.id, b]));
  const recent = earned.slice(-4).reverse();
  cont.innerHTML =
    `<p class="home-section-heading">${t("home.achievementsHeading")}</p>` +
    `<div class="achievements-row">` +
    recent
      .map((id) => {
        const emoji = byId[id] ? byId[id].emoji : "🏅";
        return (
          `<div class="achievement-chip"><span class="achievement-emoji">${emoji}</span>` +
          `<span class="achievement-label">${badgeLabel(id)}</span></div>`
        );
      })
      .join("") +
    `</div>`;
  cont.hidden = false;
}

function showMenu() {
  // Leaving an unfinished exercise back to the menu: persist the resume point
  // now (the in-memory snapshot is already set by renderQuestion) so it also
  // survives a reload or a next-day return, not just this session.
  const leavingMidLesson = !isDailyPractice && currentLesson && !el("lesson-exercise-view").hidden;

  el("lesson-menu-view").hidden = false;
  el("lesson-stats-view").hidden = true;
  el("lesson-didyouknow-view").hidden = true;
  el("lesson-exercise-view").hidden = true;
  el("lesson-checkpoint-view").hidden = true;
  el("lesson-complete-view").hidden = true;
  setNavVisible(true);

  if (leavingMidLesson) flushLessonProgress();

  // Warm personal greeting at the top (mockup: "Hi, Alex!").
  const greetTitle = el("home-greeting-title");
  if (greetTitle) greetTitle.textContent = t("home.greeting", { name: session.displayName });
  const greetSub = el("home-greeting-sub");
  if (greetSub) greetSub.textContent = t("home.greetingSub");

  // .closest, not .parentElement — the avatar now sits inside a
  // .mascot-figure wrapper (for the name caption), so its parent is no
  // longer the intro row itself.
  const menuIntroRow = el("lesson-menu-avatar").closest(".lesson-mascot-intro");
  if (session.profile.features.mascots) {
    menuIntroRow.hidden = false;
    // Not tied to a question index here (there isn't one yet) — pick randomly
    // across ALL THREE mascots for "both" so repeat visits show real variety
    // (0/1 alone never produced Sushi, since activeMascotForAsking does index % 3).
    const asker = activeMascotForAsking(Math.floor(Math.random() * 3));
    setMascotAvatar(el("lesson-menu-avatar"), asker)?.play("wave");
    el("lesson-menu-intro-line").textContent = `${asker}: ${getRandomLine(LESSON_MENU_INTRO_LINES)}`;
  } else {
    menuIntroRow.hidden = true;
  }

  renderContinueCard();
  renderDailyCard();
  renderHomeProgress();
  renderAchievements();

  // The one-tap entry to the stats screen (mastery, modules, streak, rewards,
  // badges). Label set here so it stays in sync with the translations file.
  const statsBtn = el("lesson-stats-btn");
  if (statsBtn) statsBtn.innerHTML = `${iconSvg("chart-column")} ${t("home.seeStats")}`;

  // "Did you know?" entry — shown to the young mascot tiers (Playroom…Mastery),
  // whose home screen this is; the plain adult/expert surfaces don't get it.
  const dykBtn = el("lesson-didyouknow-btn");
  if (dykBtn) {
    dykBtn.hidden = !session.profile.features.mascots;
    dykBtn.innerHTML =
      `<span class="dyk-entry-emoji">💡</span>` +
      `<span class="dyk-entry-text">` +
        `<strong>${t("didYouKnow.entry")}</strong>` +
        `<small>${t("didYouKnow.entrySub")}</small>` +
      `</span>` +
      `<span class="dyk-entry-chevron">${iconSvg("arrow-right")}</span>`;
  }

  // Heading over the lesson trail ("your lessons"), shown only for the mascot
  // tiers that actually have a trail below it.
  const listHeading = el("lesson-list-heading");
  if (listHeading) {
    const hasTrail = currentTierConfig().pool && session.profile.features.mascots;
    listHeading.textContent = t("home.lessonsHeading");
    listHeading.hidden = !hasTrail;
  }

  const tier = currentTierConfig();
  const bucket = currentStateBucket();
  const grid = el("lesson-menu-grid");
  grid.className = "lesson-accordion";
  grid.innerHTML = "";
  renderPaceNote(grid, bucket);

  // Lessons are grouped into collapsible CATEGORY cards (an accordion) instead
  // of one long trail: each category is a header (emoji, name, progress) that
  // opens to reveal its lessons as a tidy list. The category holding the next
  // unfinished lesson starts open; the rest start collapsed, so the menu is
  // short and the child can jump straight to where they are. No hard locking —
  // any lesson stays tappable for replay or skipping ahead.
  const cats = getCategories(session.profile.contentTier);
  let currentCatIdx = cats.findIndex((c) => c.lessons.some((l) => !bucket.completed[l.id]));
  if (currentCatIdx < 0) currentCatIdx = 0;
  let currentMarked = false;

  cats.forEach((category, ci) => {
    const total = category.lessons.length;
    const done = category.lessons.filter((l) => bucket.completed[l.id]).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const complete = done === total;

    const cat = document.createElement("div");
    cat.className = "lesson-cat" + (complete ? " lesson-cat--done" : "");
    const open = ci === currentCatIdx;
    if (open) cat.classList.add("is-open");

    const head = document.createElement("button");
    head.type = "button";
    head.className = "lesson-cat-head";
    head.setAttribute("aria-expanded", open ? "true" : "false");
    head.innerHTML =
      `<span class="lesson-cat-emoji">${category.emoji}</span>` +
      `<span class="lesson-cat-text">` +
        `<strong>${category.label}</strong>` +
        `<small>${t("home.categoryCount", { d: done, t: total })}</small>` +
        `<span class="lesson-cat-bar"><i style="width:${pct}%"></i></span>` +
      `</span>` +
      `<span class="lesson-cat-chevron">${iconSvg("chevron-down")}</span>`;

    const panel = document.createElement("div");
    panel.className = "lesson-cat-lessons";

    for (const lesson of category.lessons) {
      const record = bucket.completed[lesson.id];
      const maxScore = tier.maxScore(lesson);

      const row = document.createElement("button");
      row.type = "button";
      row.className = "lesson-row";
      const reviewDue = record && isReviewDue(record);
      const notYet = !record && weekLocked(lesson);
      const locked = notYet || (!record && !canStartLesson(bucket, lesson.id, { hasResume: !!resumableProgress(lesson.id) }));
      if (record) {
        row.classList.add("lesson-row--done");
        if (reviewDue) row.classList.add("lesson-row--review");
      } else if (locked) {
        row.classList.add("lesson-row--locked");
      } else if (!currentMarked) {
        row.classList.add("lesson-row--current");
        currentMarked = true;
      }

      const icon = document.createElement("span");
      icon.className = "lesson-row-icon";
      icon.textContent = lesson.emoji || "📘";
      row.appendChild(icon);

      const label = document.createElement("span");
      label.className = "lesson-row-label";
      label.textContent = lesson.label;
      row.appendChild(label);

      const status = document.createElement("span");
      if (reviewDue) {
        status.className = "lesson-row-status lesson-row-review";
        status.innerHTML = iconSvg("rotate-cw");
        status.title = t("pace.reviewDue");
      } else if (locked) {
        status.className = "lesson-row-status lesson-row-lock";
        status.innerHTML = iconSvg("lock");
        status.title = notYet ? t("school.opensWeek", { n: lesson.week }) : t("pace.lockedTitle");
      } else if (record) {
        const starCount = starsForScore(record.bestScore, maxScore);
        status.className = "lesson-row-status lesson-row-stars";
        status.innerHTML = iconSvg("star").repeat(starCount) || iconSvg("circle-check");
      } else {
        status.className = "lesson-row-status lesson-row-play";
        status.innerHTML = iconSvg("play");
      }
      row.appendChild(status);

      row.addEventListener("click", () => startLesson(lesson.id));
      panel.appendChild(row);
    }

    head.addEventListener("click", () => {
      const nowOpen = cat.classList.toggle("is-open");
      head.setAttribute("aria-expanded", nowOpen ? "true" : "false");
    });

    cat.append(head, panel);
    grid.appendChild(cat);
  });
}

// One line above the lesson list: how many new lessons are left today and how
// many reviews are waiting. It is also where a blocked tap explains itself.
function renderPaceNote(grid, bucket) {
  let note = el("lesson-pace-note");
  if (!note) {
    note = document.createElement("p");
    note.id = "lesson-pace-note";
    note.className = "pace-note";
    note.setAttribute("role", "status");
    grid.parentNode.insertBefore(note, grid);
  }
  note.classList.remove("pace-note--alert");
  if (!bucket || !bucket.completed) {
    note.hidden = true;
    return;
  }
  const cats = getCategories(session.profile.contentTier);
  const reviews = cats.reduce((n, c) => n + dueReviews(bucket, c.lessons).length, 0);
  const left = newLessonsLeftToday(bucket);
  let text = left > 0 ? t("pace.newLeft", { n: left, max: NEW_PER_DAY }) : t("pace.newNone");
  if (session.profile.school) {
    text = t("school.weekNote", { n: currentWeek(session.profile.school.startDate) }) + " " + text;
  }
  if (reviews > 0) text += " " + t(reviews === 1 ? "pace.reviewsOne" : "pace.reviewsMany", { n: reviews });
  note.textContent = text;
  note.hidden = false;
}

function showWeekBlocked(week) {
  const note = el("lesson-pace-note");
  if (!note) return;
  note.textContent = t("school.blocked", { n: week });
  note.classList.add("pace-note--alert");
  note.hidden = false;
  note.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function showPaceBlocked() {
  const note = el("lesson-pace-note");
  if (!note) return;
  note.textContent = t("pace.blocked", { max: NEW_PER_DAY });
  note.classList.add("pace-note--alert");
  note.scrollIntoView({ behavior: "smooth", block: "center" });
}

// The reward ladder agreed with the parents, always visible above the lesson
// grid so the child sees exactly what finishing the module is worth: screen
// time per lesson, and the level's money bonus at 100%.
function renderRewardsCard() {
  const card = el("lesson-rewards-card");
  if (!card) return; // older/cached index.html without this element — skip, don't crash
  const rewards = computeRewards(session.state, session.profile.contentTier);
  if (!rewards) {
    card.hidden = true;
    return;
  }

  const pct = rewards.totalLessons
    ? Math.min(100, Math.round((rewards.lessonsCompleted / rewards.totalLessons) * 100))
    : 0;
  const bonusText = rewards.bonusEarned
    ? t("rewards.bonusEarned", { x: bonusPhrase(rewards) })
    : t("rewards.bonusToward", { n: rewards.totalLessons, x: bonusPhrase(rewards) });

  // Premium layout: a prominent progress bar with a percent, then the reward
  // terms as icon-tile rows (screen-time per lesson + the end-of-module bonus).
  card.innerHTML =
    `<p class="rewards-card-heading">${iconSvg("trophy")} ${t("rewards.heading")}</p>` +
    `<div class="rewards-progress">` +
      `<div class="rewards-progress-top">` +
        `<span>${t("rewards.progress", { a: rewards.lessonsCompleted, b: rewards.totalLessons })}</span>` +
        `<b>${pct}%</b>` +
      `</div>` +
      `<div class="rewards-bar"><i style="width:${pct}%"></i></div>` +
    `</div>` +
    `<div class="rewards-items">` +
      `<div class="rewards-item">` +
        `<span class="rewards-item-ico">${iconSvg("timer")}</span>` +
        `<span class="rewards-item-text">${t("rewards.perLesson", { x: perLessonPhrase(rewards), y: earnedPhrase(rewards) })}</span>` +
      `</div>` +
      `<div class="rewards-item${rewards.bonusEarned ? " rewards-item--earned" : ""}">` +
        `<span class="rewards-item-ico">${iconSvg("gift")}</span>` +
        `<span class="rewards-item-text">${bonusText}</span>` +
      `</div>` +
    `</div>`;

  card.hidden = false;
}

// ---- Stats screen ----
// Everything that used to compete with the daily card on the home screen now
// lives here: word mastery, per-module completion, the streak card, the reward
// ladder and the badge wall. Reached via the "Statisticile mele" button.
function showStats() {
  el("lesson-menu-view").hidden = true;
  el("lesson-stats-view").hidden = false;
  el("lesson-didyouknow-view").hidden = true;
  el("lesson-exercise-view").hidden = true;
  el("lesson-checkpoint-view").hidden = true;
  el("lesson-complete-view").hidden = true;
  setNavVisible(true);
  renderWordsCard();
  renderModulesProgress();
  renderActivityChart(el("stats-activity"), session.state.gamification && session.state.gamification.practiceDays);
  renderStreakCard();
  renderRewardsCard();
  renderStatsBadges();
  el("lesson-stats-view").scrollTop = 0;
}

// ── "Did you know?" — fun facts about Romania ──────────────────────────────
// A separate, browsable section reached from the home screen. It has three
// parts: a featured fact card with a "random fact" button (invites tapping),
// a row of domain chips that filter, and the filtered list below. Each fact is
// English (reading practice) with the Romanian translation revealed on tap.

async function showDidYouKnow() {
  el("lesson-menu-view").hidden = true;
  el("lesson-stats-view").hidden = true;
  el("lesson-didyouknow-view").hidden = false;
  el("lesson-exercise-view").hidden = true;
  el("lesson-checkpoint-view").hidden = true;
  el("lesson-complete-view").hidden = true;
  setNavVisible(true);

  el("lesson-dyk-intro").textContent = t("didYouKnow.intro");
  el("lesson-dyk-list-heading").textContent = t("didYouKnow.listHeading");

  // Fill the featured fact + chips; loads the fact bank on demand (the view's
  // static headings are already up). Lives in js/lessons-didyouknow.js.
  await renderDidYouKnow();
  el("lesson-didyouknow-view").scrollTop = 0;
}

function renderWordsCard() {
  const card = el("stats-words");
  if (!card) return;
  const tier = currentTierConfig();
  if (!tier.pool) { card.hidden = true; return; }
  const labels = tier.pool.map(tier.itemLabel);
  const s = srsStats(session.state, session.profile.contentTier, labels);
  card.innerHTML =
    `<p class="stats-card-heading">${iconSvg("book-open")} ${t("stats.wordsHeading")}</p>` +
    `<div class="stats-figures">` +
      `<div class="stats-fig stats-fig--good"><b>${s.mastered}</b><span>${t("stats.mastered")}</span></div>` +
      `<div class="stats-fig stats-fig--learn"><b>${s.learning}</b><span>${t("stats.learning")}</span></div>` +
      `<div class="stats-fig stats-fig--muted"><b>${s.total}</b><span>${t("stats.total")}</span></div>` +
    `</div>`;
  card.hidden = false;
}

function renderModulesProgress() {
  const card = el("stats-modules");
  if (!card) return;
  const bucket = currentStateBucket();
  card.className = "stats-modules"; // a plain section (its children are the cards), not one big card
  let cards = "";
  for (const c of getCategories(session.profile.contentTier)) {
    const total = c.lessons.length;
    const done = c.lessons.filter((l) => bucket.completed[l.id]).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const cls = done === total ? " stats-mod-card--done" : "";
    cards +=
      `<div class="stats-mod-card${cls}">` +
      `<span class="stats-mod-emoji">${c.emoji}</span>` +
      `<div class="stats-mod-main">` +
      `<div class="stats-mod-top"><span>${c.label}</span><b>${done}/${total}</b></div>` +
      `<div class="stats-mod-bar"><i style="width:${pct}%"></i></div>` +
      `</div>` +
      `</div>`;
  }
  card.innerHTML =
    `<p class="stats-section-heading">${iconSvg("clipboard-list")} ${t("stats.lessonsHeading")}</p>` +
    `<div class="stats-mod-list">${cards}</div>`;
  card.hidden = false;
}

function renderStatsBadges() {
  const card = el("stats-badges");
  if (!card) return;
  const unlocked = new Set(session.state.gamification ? session.state.gamification.badges : []);
  let chips = "";
  for (const b of BADGES) {
    const locked = unlocked.has(b.id) ? "" : " gamification-badge-chip--locked";
    chips += `<span class="gamification-badge-chip${locked}">${b.emoji} ${badgeLabel(b.id)}</span>`;
  }
  card.innerHTML = `<p class="stats-card-heading">${iconSvg("award")} ${t("stats.badgesHeading")}</p><div class="gamification-badges-panel">${chips}</div>`;
  card.hidden = false;
}

// Shared thresholds for the menu cards and the complete screen:
// 3 stars >= 90%, 2 >= 70%, 1 >= 50%, 0 below.
function starsForScore(score, max) {
  const ratio = score / max;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  if (ratio >= 0.5) return 1;
  return 0;
}

// Today's spaced-repetition session: everything due for review, topped up with
// a few brand-new words. Each item is drilled with an exercise type matched to
// how well it is already known (recognition first, production once it sticks),
// so the same vocabulary keeps producing fresh practice for months.
function startDailyPractice() {
  const tier = currentTierConfig();
  if (!tier.pool) return;
  const contentTier = session.profile.contentTier;

  const labels = tier.pool.map(tier.itemLabel);
  const { all } = buildDailyItems(session.state, contentTier, labels, { maxDue: 14, maxNew: 6 });
  if (all.length === 0) return;

  const byLabel = new Map(tier.pool.map((i) => [tier.itemLabel(i), i]));
  const questions = all.map((label) => {
    const item = byLabel.get(label);
    const entry = getEntry(session.state, contentTier, label);
    const type = exerciseTypeForLevel(entry ? entry.level : 0, tier.exerciseTypes);
    return tier.buildQuestion(item, tier.pool, type);
  });

  // Fisher-Yates so review and new items are interleaved, not grouped.
  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }

  isDailyPractice = true;
  currentLesson = { id: "__daily__", label: "Practica de azi" };
  currentQueue = questions;
  currentIndex = 0;
  currentScore = 0;

  el("lesson-menu-view").hidden = true;
  el("lesson-exercise-view").hidden = false;
  el("lesson-checkpoint-view").hidden = true;
  el("lesson-complete-view").hidden = true;
  setNavVisible(false);

  renderQuestion();
}

function startLesson(lessonId) {
  const tier = currentTierConfig();
  const saved = resumableProgress(lessonId);
  const bucket = currentStateBucket();
  const lessonMeta = getCategories(session.profile.contentTier)
    .flatMap((c) => c.lessons)
    .find((l) => l.id === lessonId);
  if (weekLocked(lessonMeta)) {
    showWeekBlocked(lessonMeta.week);
    return;
  }
  if (!canStartLesson(bucket, lessonId, { hasResume: !!saved })) {
    showPaceBlocked();
    return;
  }
  registerLessonStart(bucket, lessonId, { hasResume: !!saved });

  isDailyPractice = false;
  currentLesson = tier.getLessonFn(lessonId);

  // Resume where the child left off, if this lesson was paused mid-way;
  // otherwise build a fresh 50-question queue.
  if (saved) {
    currentQueue = saved.queue;
    currentIndex = saved.index;
    currentScore = saved.score || 0;
  } else {
    currentQueue = tier.buildQueue(currentLesson);
    currentIndex = 0;
    currentScore = 0;
  }

  currentStateBucket().lastLessonId = lessonId;

  el("lesson-menu-view").hidden = true;
  el("lesson-exercise-view").hidden = false;
  el("lesson-checkpoint-view").hidden = true;
  el("lesson-complete-view").hidden = true;
  setNavVisible(false);

  renderQuestion();
}

// Offers the "🇷🇴 Romanian" hint for the current question when it is a safe type
// (see RO_HINT_TYPES) and the item has a Romanian translation. Tapping reveals
// the translation and remembers the choice (roHintAuto) so it auto-reveals for
// the rest of the session — a learner who wants the aid shouldn't have to tap
// it on every question. Nothing shows for the excluded types, so the exercise
// is never trivially solved by the hint.
function setupRoHint(question) {
  const btn = el("lesson-ro-hint-btn");
  const line = el("lesson-ro-hint-line");
  if (!btn || !line) return; // stale-cache HTML without the hint elements
  const ro = RO_HINT_TYPES.has(question.type) ? getItemTranslation(question) : null;
  if (!ro) {
    btn.hidden = true;
    line.hidden = true;
    return;
  }
  const reveal = () => {
    line.textContent = `🇷🇴 ${ro}`;
    line.hidden = false;
    btn.hidden = true;
    roHintAuto = true;
  };
  btn.innerHTML = `🇷🇴 ${t("lesson.roHint")}`;
  btn.onclick = reveal;
  if (roHintAuto) {
    reveal();
  } else {
    btn.hidden = false;
    line.hidden = true;
    line.textContent = "";
  }
}

// A lesson drawing (assets/lessons/<img>.webp). If it cannot load, the emoji
// takes its place, so a question never shows an empty picture.
function lessonPicture(img, emoji, alt) {
  const pic = document.createElement("img");
  pic.className = "lesson-picture";
  pic.width = 480;
  pic.height = 480;
  pic.alt = alt;
  pic.onerror = () => pic.replaceWith(document.createTextNode(emoji));
  pic.src = `assets/lessons/${img}.webp`;
  return pic;
}

function renderQuestion() {
  const question = currentQueue[currentIndex];
  const tier = currentTierConfig();
  // Remember this position, so leaving now resumes on this exact question.
  stashLessonProgress(currentIndex);
  el("lesson-progress-label").textContent = `${currentIndex + 1} / ${currentQueue.length}`;
  el("lesson-progress-fill").style.width = `${((currentIndex + 1) / currentQueue.length) * 100}%`;

  const usesMascots = session.profile.features.mascots;
  const asker = usesMascots ? activeMascotForAsking(currentIndex) : null;
  const promptAvatar = el("lesson-prompt-avatar");
  const stemLine = getRandomLine(tier.stemLines[question.written ? `${question.type}-written` : question.type]);
  if (usesMascots) {
    promptAvatar.hidden = false;
    // Live Bobo says hi on the first question, then ponders along with the child.
    setMascotAvatar(promptAvatar, asker)?.play(currentIndex === 0 ? "wave" : "think");
    el("lesson-prompt-text").textContent = `${asker}: ${stemLine}`;
  } else {
    promptAvatar.hidden = true;
    el("lesson-prompt-text").textContent = stemLine;
  }

  // Reset per-question interactive state shared by every type.
  el("lesson-reaction-avatar").hidden = true;
  el("lesson-reaction-line").textContent = "";
  el("lesson-translation-line").hidden = true;
  el("lesson-replay-btn").hidden = true;
  el("lesson-next-btn").hidden = true;
  promptAvatar.style.cursor = "default";
  promptAvatar.onclick = null;

  const stem = el("lesson-question-stem");
  const optionsGrid = el("lesson-options-grid");
  const unscrambleArea = el("lesson-unscramble-area");
  const sayArea = el("lesson-say-area");
  if (sayArea) sayArea.hidden = true;
  setupRoHint(question);

  if (question.type === "unscramble") {
    stem.hidden = true;
    optionsGrid.hidden = true;
    unscrambleArea.hidden = false;
    renderUnscramble(question, { target: question.sentence.en, joiner: " " });
    return;
  }

  // Spelling: build the English word letter by letter. The prompt shows the
  // picture and the Romanian meaning — never the English, that IS the answer.
  if (question.type === "spell") {
    stem.hidden = false;
    if (question.word.img) {
      stem.replaceChildren(lessonPicture(question.word.img, question.word.emoji, ""), question.word.ro);
    } else {
      stem.textContent = `${question.word.emoji}  ${question.word.ro}`;
    }
    stem.className = "lesson-question-stem lesson-question-stem--spell";
    stem.style.cursor = "default";
    stem.onclick = null;
    optionsGrid.hidden = true;
    unscrambleArea.hidden = false;
    renderUnscramble(question, { target: question.word.en, joiner: "" });
    return;
  }

  // Recall: the grammar answer, built from tiles instead of picked from a list.
  // Production practice — the child must produce the form, not recognise it.
  if (question.type === "grammar-recall") {
    stem.hidden = false;
    stem.textContent = question.mcq.q;
    stem.className = "lesson-question-stem lesson-question-stem--grammar-recall";
    stem.style.cursor = "default";
    stem.onclick = null;
    optionsGrid.hidden = true;
    unscrambleArea.hidden = false;
    renderUnscramble(question, {
      target: question.mcq.options[question.mcq.correct],
      joiner: question.joiner,
    });
    return;
  }

  // Pronunciation: show the text, model it out loud, then let the child say it.
  if (question.type === "say" || question.type === "say-sentence") {
    const target = question.type === "say" ? question.word.en : question.sentence.en;
    stem.hidden = false;
    stem.textContent = target;
    stem.className = `lesson-question-stem lesson-question-stem--${question.type}`;
    optionsGrid.hidden = true;
    unscrambleArea.hidden = true;

    // Hear it first, then repeat it — model before production.
    const askerVoice = usesMascots
      ? LESSON_MASCOT_VOICES[asker] || KIDS_VOICE_OPTIONS
      : { voice: learnerVoiceKey(session.profile) };
    stem.style.cursor = "pointer";
    stem.onclick = () => speakAsMascot(target, askerVoice, promptAvatar);
    speakAsMascot(target, askerVoice, promptAvatar);

    renderSayExercise(question, target);
    return;
  }

  stem.hidden = false;
  optionsGrid.hidden = false;
  unscrambleArea.hidden = true;

  let spokenTarget = null;
  let canReplayNow = false;

  if (question.type === "picture") {
    stem.textContent = question.word.en;
    spokenTarget = question.word.en;
    canReplayNow = true;
  } else if (question.type === "listen") {
    // Listening drill: the WORD is the audio, never shown as text.
    stem.innerHTML = iconSvg("volume-2");
    spokenTarget = question.word.en;
    canReplayNow = true;
  } else if (question.type === "en-ro") {
    // English shown, pick the Romanian meaning — hearing it helps, and the
    // answer (Romanian) isn't given away.
    stem.textContent = question.word.en;
    spokenTarget = question.word.en;
    canReplayNow = true;
  } else if (question.type === "listen-sentence") {
    stem.innerHTML = iconSvg("volume-2");
    spokenTarget = question.sentence.en;
    canReplayNow = true;
  } else if (question.type === "translation") {
    stem.textContent = question.word.ro;
  } else if (question.type === "fill-blank") {
    stem.textContent = question.sentence.blankSentence;
  } else if (question.type === "picture-sentence") {
    if (question.sentence.img) {
      stem.replaceChildren(lessonPicture(question.sentence.img, question.sentence.emoji, "Picture for this question"));
    } else {
      stem.textContent = question.sentence.emoji;
    }
  } else if (question.type === "grammar-mcq") {
    stem.textContent = question.mcq.q;
  } else if (question.type === "grammar-fix") {
    stem.textContent = question.wrongSentence;
  } else if (question.type === "grammar-why") {
    stem.textContent = question.correctSentence;
  }
  stem.className = `lesson-question-stem lesson-question-stem--${question.type}`;

  // Only "picture" (Beginner) questions are replayable pre-answer — the
  // English word is already shown as the stem, so hearing it reinforces
  // pronunciation without giving away the answer (the answer is the
  // picture/sentence). Fill-blank/translation/picture-sentence would reveal
  // or mispronounce (Romanian, en-US TTS) the answer if spoken before
  // answering, so they stay silent until the reaction (see finalizeAnswer).
  if (canReplayNow) {
    // Spoken in the asking mascot's own voice, so who you see is who you hear.
    const askerVoice = usesMascots
      ? LESSON_MASCOT_VOICES[asker] || KIDS_VOICE_OPTIONS
      : { voice: learnerVoiceKey(session.profile) };
    promptAvatar.style.cursor = "pointer";
    promptAvatar.onclick = () => speakAsMascot(spokenTarget, askerVoice, promptAvatar);
    stem.style.cursor = "pointer";
    stem.onclick = () => speakAsMascot(spokenTarget, askerVoice, promptAvatar);
    speakAsMascot(spokenTarget, askerVoice, promptAvatar);
  } else {
    stem.style.cursor = "default";
    stem.onclick = null;
  }

  // Full-sentence options need a single column and smaller text to stay
  // readable; word/emoji options keep the bigger two-column layout.
  const hasLongOptions =
    question.type === "picture-sentence" ||
    question.type === "grammar-why" ||
    ((question.type === "grammar-mcq" || question.type === "grammar-fix") &&
      question.options.some((o) => o.value.length > 18));
  optionsGrid.classList.toggle("lesson-options-grid--sentences", hasLongOptions);
  // "picture" is the only type whose OPTIONS are emoji (pick the picture for the
  // word) — render those big so a child can actually tell them apart.
  optionsGrid.classList.toggle(
    "lesson-options-grid--emoji",
    (question.type === "picture" || question.type === "listen") && !question.written
  );

  optionsGrid.innerHTML = "";
  for (const [i, option] of question.options.entries()) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lesson-option-btn";
    if (option.img) {
      btn.classList.add("lesson-option-btn--picture");
      btn.append(lessonPicture(option.img, option.value, `Picture ${i + 1}`));
    } else {
      btn.textContent = option.value;
    }
    btn.addEventListener("click", () => handleOptionAnswer(option, btn));
    optionsGrid.appendChild(btn);
  }
}

// Word-chip tap-to-build interaction for the "unscramble" exercise type —
// tap a bank chip to move it into the build strip (in tap order), tap a
// build-strip chip to send it back, then "Check" validates exact order.
// Tap-to-build interaction, shared by two exercise types: "unscramble" joins
// WORD chips with spaces to rebuild a sentence, "spell" joins LETTER chips with
// nothing to rebuild a word. Only the target string and the joiner differ.
function renderUnscramble(question, { target, joiner = " " } = {}) {
  const bank = el("lesson-unscramble-bank");
  const build = el("lesson-unscramble-build");
  const checkBtn = el("lesson-unscramble-check-btn");
  const placedIndexes = [];
  const isLetters = joiner === "";

  function draw() {
    bank.innerHTML = "";
    question.tokens.forEach((token, idx) => {
      if (placedIndexes.includes(idx)) return;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = isLetters ? "word-chip word-chip--letter" : "word-chip";
      chip.textContent = token === " " ? "␣" : token;
      chip.addEventListener("click", () => {
        placedIndexes.push(idx);
        draw();
      });
      bank.appendChild(chip);
    });

    build.innerHTML = "";
    placedIndexes.forEach((idx, pos) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = isLetters ? "word-chip word-chip--placed word-chip--letter" : "word-chip word-chip--placed";
      chip.textContent = question.tokens[idx] === " " ? "␣" : question.tokens[idx];
      chip.addEventListener("click", () => {
        placedIndexes.splice(pos, 1);
        draw();
      });
      build.appendChild(chip);
    });
  }

  draw();
  checkBtn.disabled = false;

  checkBtn.onclick = () => {
    checkBtn.disabled = true;
    const built = placedIndexes.map((idx) => question.tokens[idx]).join(joiner);
    const wasCorrect = built === target;
    if (!wasCorrect) {
      build.querySelectorAll(".word-chip").forEach((c) => c.classList.add("word-chip--wrong-order"));
    }
    [...bank.children, ...build.children].forEach((c) => {
      c.disabled = true;
    });
    finalizeAnswer(question, wasCorrect);
  };
}

// Deliberately forgiving: a child's accent plus browser speech recognition is
// never exact. A single word passes if any alternative contains it; a sentence
// passes when most of its words came through. Better to encourage than to fail
// a child who actually said it fine.
function matchesSpoken(heard, target) {
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const wanted = norm(target);
  if (!wanted) return false;
  const alternatives = String(heard || "").split("|").map(norm).filter(Boolean);
  if (!alternatives.length) return false;

  const wantedWords = wanted.split(" ");
  for (const alt of alternatives) {
    if (alt === wanted || alt.includes(wanted)) return true;
    if (wantedWords.length > 1) {
      const altWords = new Set(alt.split(" "));
      const hits = wantedWords.filter((w) => altWords.has(w)).length;
      if (hits / wantedWords.length >= 0.6) return true;
    }
  }
  return false;
}

function renderSayExercise(question, target) {
  const sayArea = el("lesson-say-area");
  const micBtn = el("lesson-mic-btn");
  const status = el("lesson-say-status");
  const skipBtn = el("lesson-say-skip-btn");
  if (!sayArea || !micBtn) return;

  sayArea.hidden = false;
  micBtn.disabled = false;
  micBtn.classList.remove("mic-btn--listening");
  skipBtn.hidden = false;

  const supported = isSpeechInputAvailable();

  if (!supported) {
    // No speech recognition on this browser: fall back to an honest self-check
    // rather than pretending to grade something we cannot hear.
    micBtn.innerHTML = iconSvg("circle-check");
    status.textContent = t("lesson.sayReady");
    micBtn.onclick = () => {
      sayArea.hidden = true;
      finalizeAnswer(question, true);
    };
  } else {
    micBtn.innerHTML = iconSvg("mic");
    status.textContent = t("lesson.sayPrompt");
    micBtn.onclick = async () => {
      micBtn.disabled = true;
      micBtn.classList.add("mic-btn--listening");
      status.textContent = t("lesson.listening");
      try {
        const heard = await recognizeOnce({ lang: "en-US" });
        const wasCorrect = matchesSpoken(heard, target);
        const first = String(heard || "").split("|")[0].trim();
        status.textContent = first ? t("lesson.heard", { text: first }) : t("lesson.heardNothing");
        sayArea.hidden = true;
        finalizeAnswer(question, wasCorrect);
      } catch {
        // Mic blocked or unavailable — never trap the child on this question.
        micBtn.disabled = false;
        micBtn.classList.remove("mic-btn--listening");
        status.textContent = t("lesson.micFail");
      }
    };
  }

  skipBtn.onclick = () => {
    sayArea.hidden = true;
    finalizeAnswer(question, false); // counts as missed, so it comes back sooner
  };
}

function handleOptionAnswer(chosenOption, chosenBtn) {
  const question = currentQueue[currentIndex];
  const optionButtons = [...el("lesson-options-grid").children];
  for (const btn of optionButtons) {
    btn.disabled = true;
  }

  const wasCorrect = chosenOption.isCorrect;
  if (wasCorrect) {
    chosenBtn.classList.add("lesson-option-btn--correct");
  } else {
    chosenBtn.classList.add("lesson-option-btn--incorrect");
    const correctIndex = question.options.findIndex((o) => o.isCorrect);
    optionButtons[correctIndex].classList.add("lesson-option-btn--correct");
  }

  finalizeAnswer(question, wasCorrect);
}

// Shared by every exercise type once an answer is locked in: scoring,
// mascot reaction, TTS, the replay button, advancing, and parent-sync
// logging.
function finalizeAnswer(question, wasCorrect) {
  question.wasCorrect = wasCorrect; // recorded for the lesson-completion mastery summary
  if (wasCorrect) currentScore += 1;

  // Feed the spaced-repetition schedule from EVERY answer — a normal themed
  // lesson advances mastery just like the daily review does, so the two share
  // one memory of what this child actually knows.
  if (currentTierConfig().pool) {
    recordAnswer(session.state, session.profile.contentTier, getItemLabel(question), wasCorrect);
  }

  const usesMascots = session.profile.features.mascots;
  const reactionAvatar = el("lesson-reaction-avatar");
  const spokenAnswer = getSpokenAnswer(question);
  let replayVoice;

  if (usesMascots) {
    const reactor = activeMascotForReaction(wasCorrect);
    reactionAvatar.hidden = false;
    setMascotAvatar(reactionAvatar, reactor)?.play(wasCorrect ? "happy" : "oops");
    // The asker stops pondering once the answer is in.
    if (liveMascots.get(el("lesson-prompt-avatar"))?.mascot.state === "think") {
      liveMascots.get(el("lesson-prompt-avatar")).mascot.play("idle");
    }
    // One-shot emotional reaction on the portrait: a happy jump for a correct
    // answer, a sympathetic head-wobble for a miss. Class removed + reflow so
    // the animation replays on every answer, not just the first.
    reactionAvatar.classList.remove("mascot-celebrate", "mascot-sad");
    void reactionAvatar.offsetWidth;
    reactionAvatar.classList.add(wasCorrect ? "mascot-celebrate" : "mascot-sad");
    const reactionLine = getRandomLine(wasCorrect ? CORRECT_REACTION_LINES : INCORRECT_REACTION_LINES);
    el("lesson-reaction-line").textContent = `${reactor}: ${reactionLine}`;

    // Bilingual reinforcement for the mascot tiers — every answer shows the
    // English item with its Romanian meaning, right in the speech bubble.
    const translation = getItemTranslation(question);
    if (translation) {
      el("lesson-translation-line").textContent = `🇬🇧 ${getItemLabel(question)}  =  🇷🇴 ${translation}`;
      el("lesson-translation-line").hidden = false;
    }

    // Always speak the actual correct answer out loud here (not just the
    // flavor line) — this is the one moment every question guarantees the
    // child hears it pronounced, whether they got it right or not. Spoken in
    // the reacting mascot's own voice (Bobo vs Fizz sound different).
    replayVoice = LESSON_MASCOT_VOICES[reactor] || KIDS_VOICE_OPTIONS;
    speakAsMascot(`${reactionLine} ${spokenAnswer}.`, replayVoice, reactionAvatar);
  } else {
    // Grown-up tiers: no mascots, and the WHY matters more than cheering —
    // show the authored explanation when the question has one.
    reactionAvatar.hidden = true;
    const verdict = wasCorrect ? "Correct!" : "Not quite.";
    const explanation = question.mcq && question.mcq.explain ? ` ${question.mcq.explain}` : "";
    el("lesson-reaction-line").textContent = `${verdict}${explanation}`;
    replayVoice = { voice: learnerVoiceKey(session.profile) }; // teen/adult voice, not a cartoon one
    speak(spokenAnswer, replayVoice);
  }

  // Interactive replay — tap to hear the answer again as many times as wanted.
  const replayBtn = el("lesson-replay-btn");
  replayBtn.hidden = false;
  replayBtn.onclick = () =>
    usesMascots ? speakAsMascot(spokenAnswer, replayVoice, reactionAvatar) : speak(spokenAnswer, replayVoice);

  const isLast = currentIndex === currentQueue.length - 1;
  // A checkpoint falls after every PART_SIZE-th question (10, 20, 30, 40) — but
  // never as the very last step (results screen is the natural stop), and never
  // in the short daily-review session (it isn't a 50-question themed lesson).
  const atPartBoundary = !isLast && !isDailyPractice && (currentIndex + 1) % PART_SIZE === 0;
  const nextBtn = el("lesson-next-btn");
  nextBtn.innerHTML = (isLast ? t("lesson.seeResults") : t("lesson.next")) + ` ${iconSvg("arrow-right")}`;
  nextBtn.hidden = false;
  nextBtn.onclick = isLast ? finishLesson : atPartBoundary ? showCheckpoint : advanceToNextQuestion;

  // This question is answered — resume should pick up at the NEXT one (its
  // wasCorrect flag is kept in the stored queue for the recap). Persist to Drive
  // so the position survives leaving the tier (which re-fetches state) or
  // closing the app entirely.
  if (!isLast) {
    stashLessonProgress(currentIndex + 1);
    persistStateSoon();
  }

  recordTurnForParentSync(session.state, {
    role: "user",
    text: `[Lesson: ${currentLesson.label}] ${questionTypeLabel(question.type)} "${getItemLabel(question)}" — ${wasCorrect ? "correct!" : "incorrect"}`,
    ts: new Date().toISOString(),
  });
}

function advanceToNextQuestion() {
  currentIndex += 1;
  renderQuestion();
}

// Shown after every PART_SIZE questions: a short "part X of 5 done" screen with
// a choice to push on or stop. The resume point is already at the next question,
// so stopping and returning later picks up exactly here.
function showCheckpoint() {
  const doneCount = currentIndex + 1; // questions answered so far
  const totalParts = Math.ceil(currentQueue.length / PART_SIZE);
  const partDone = Math.round(doneCount / PART_SIZE);

  el("checkpoint-title").textContent = t("lesson.checkpointTitle", { n: partDone, total: totalParts });
  el("checkpoint-sub").textContent = t("lesson.checkpointSub", { done: doneCount, total: currentQueue.length });
  el("checkpoint-continue-btn").innerHTML = `${t("lesson.checkpointContinue")} ${iconSvg("arrow-right")}`;
  el("checkpoint-stop-btn").innerHTML = `${iconSvg("home")} ${t("lesson.checkpointStop")}`;
  el("checkpoint-stop-hint").textContent = t("lesson.checkpointStopHint");

  const dots = el("checkpoint-dots");
  if (dots) {
    dots.innerHTML = "";
    for (let i = 0; i < totalParts; i++) {
      const dot = document.createElement("span");
      dot.className = "checkpoint-dot" + (i < partDone ? " checkpoint-dot--done" : "");
      dots.appendChild(dot);
    }
  }

  el("lesson-exercise-view").hidden = true;
  el("lesson-checkpoint-view").hidden = false;

  // Belt and braces: the resume point was stashed at the next question in
  // finalizeAnswer; flush it to Drive now so "stop" survives a close/crash.
  flushLessonProgress();
}

function checkpointContinue() {
  el("lesson-checkpoint-view").hidden = true;
  el("lesson-exercise-view").hidden = false;
  advanceToNextQuestion();
}

function finishLesson() {
  const total = currentQueue.length;
  const score = currentScore;
  const tier = currentTierConfig();
  const bucket = currentStateBucket();

  // Snapshot before recording the completion, so a first-time completion of
  // the final lesson is detectable as "the bonus was JUST earned".
  const rewardsBefore = computeRewards(session.state, session.profile.contentTier);

  // The daily review isn't a themed lesson, so there is no lesson to mark as
  // completed — its progress lives entirely in the spaced-repetition schedule
  // (already updated per answer in finalizeAnswer).
  const existing = isDailyPractice ? null : bucket.completed[currentLesson.id];
  const pace = isDailyPractice ? null : scheduleAfterAttempt(existing, score, total);
  if (pace && pace.outcome === "failed-new") {
    // Below the pass mark: the lesson stays open. Keep the attempt on record
    // (best score, tries) without marking it done or paying for it.
    if (!bucket.tries) bucket.tries = {};
    const prev = bucket.tries[currentLesson.id];
    bucket.tries[currentLesson.id] = {
      bestScore: prev ? Math.max(prev.bestScore, score) : score,
      attempts: prev ? prev.attempts + 1 : 1,
      lastTriedAt: new Date().toISOString(),
    };
    clearLessonProgress(currentLesson.id);
  } else if (!isDailyPractice) {
    const masteredSet = new Set(existing ? existing[tier.masteryField] : []);
    // An item counts once it's been answered correctly at least once, in this
    // or any past attempt — a simple accumulating mastery set.
    for (const q of currentQueue) {
      if (q.wasCorrect) masteredSet.add(getItemLabel(q));
    }

    bucket.completed[currentLesson.id] = {
      bestScore: existing ? Math.max(existing.bestScore, score) : score,
      attempts: existing ? existing.attempts + 1 : 1,
      lastCompletedAt: new Date().toISOString(),
      [tier.masteryField]: [...masteredSet],
      ...(existing ? { reviewStage: existing.reviewStage, reviewDue: existing.reviewDue, mastered: existing.mastered } : {}),
      ...pace.schedule,
    };
    // Lesson is done — drop its saved resume point.
    clearLessonProgress(currentLesson.id);
  } else {
    // Daily practice is once per day: record the date it was completed so the
    // home card locks until tomorrow (the SRS would otherwise keep offering new
    // words the same day).
    if (!session.state.dailyPractice) session.state.dailyPractice = {};
    session.state.dailyPractice[session.profile.contentTier] = todayLocalDateString();
  }

  const newlyUnlocked = updateGamificationAfterLesson(session.state);
  renderGamificationBar();

  const rewards = computeRewards(session.state, session.profile.contentTier);
  // Daily practice marks no lesson complete and never increases lessonsCompleted,
  // so it must NOT count as a first completion — otherwise it logs a phantom
  // "[Reward] First completion …" line (real screen-time the family pays) and
  // shows the per-lesson "earned" text every single day.
  const isFirstCompletion = !!pace && pace.outcome === "passed-new";
  const bonusJustEarned = !!(rewards && rewards.bonusEarned && rewardsBefore && !rewardsBefore.bonusEarned);

  recordTurnForParentSync(session.state, {
    role: "assistant",
    text: `[Lesson: ${currentLesson.label}] Finished with ${score}/${total} correct.` +
      (pace ? ` ${PACE_LOG[pace.outcome]}` : " 🎉"),
    ts: new Date().toISOString(),
  });

  // The parent transcript is where rewards get "cashed in" — log them as
  // explicit lines the parent can act on.
  if (rewards && isFirstCompletion) {
    recordTurnForParentSync(session.state, {
      role: "assistant",
      text: `[Reward] First completion of "${currentLesson.label}" — earned +${perLessonPhrase(rewards)} (total: ${earnedPhrase(rewards)}).`,
      ts: new Date().toISOString(),
    });
  }
  if (bonusJustEarned) {
    recordTurnForParentSync(session.state, {
      role: "assistant",
      text: `[Reward] 🎁 MODULE COMPLETE — all ${rewards.totalLessons} lessons of the ${rewards.tier} level done. The agreed bonus is ${bonusPhrase(rewards)}!`,
      ts: new Date().toISOString(),
    });
  }

  saveState(session.accessToken, session.fileId, session.state);

  // Publishes the parent-readable report into the child's own Drive. Throttled
  // to once a day inside publishProgressDoc, so calling it after every lesson
  // costs nothing. Deliberately fire-and-forget: the child moves straight on to
  // the completion screen regardless of what Drive does.
  const parentEmails = parentEmailsForEmail(session.userEmail);
  if (parentEmails.length) {
    publishProgressDoc({
      accessToken: session.accessToken,
      state: session.state,
      memberName: session.displayName,
      profileId: session.profile.id,
      parentEmails,
    })
      .then(({ changed }) => {
        // The doc's id and share list live in the state file, so a successful
        // publish has to be persisted or the next session makes a second doc.
        if (changed) saveState(session.accessToken, session.fileId, session.state);
      })
      .catch((err) => console.warn("Progress report failed (non-fatal):", err));
  }

  if (session.profile.features.parentVisible) {
    syncProgress({
      userEmail: session.userEmail,
      profileId: session.profile.id,
      displayName: session.displayName,
      gamification: gamificationWithRewards(session.state, session.profile),
      progress: session.state.progress,
      date: session.state.parentSync.todayDate || todayLocalDateString(),
      turns: session.state.parentSync.todayTurns,
    }).catch((err) => console.warn("Parent-progress sync failed (non-fatal):", err));
  }

  showComplete(score, total, newlyUnlocked, { rewards, isFirstCompletion, bonusJustEarned, pace });
}

const PACE_LOG = {
  "passed-new": "Passed. 🎉",
  "failed-new": "Below the pass mark, to be tried again.",
  "review-passed": "Review passed. 🎉",
  "review-failed": "Review below the pass mark, back tomorrow.",
  replay: "Practice replay.",
};

function showComplete(score, total, newlyUnlocked, rewardInfo = {}) {
  el("lesson-exercise-view").hidden = true;
  el("lesson-complete-view").hidden = false;
  setNavVisible(false);

  const completeAvatar = el("lesson-complete-avatar");
  if (session.profile.features.mascots) {
    completeAvatar.hidden = false;
    const closer = activeMascotForComplete();
    const live = setMascotAvatar(completeAvatar, closer);
    // A different silly little "antic" (spin, jump, backflip...) every time, so
    // finishing a lesson always ends with Bobo or Fizz doing something fun.
    // Live Bobo has his own victory dance, so the caption matches what he does.
    let antic;
    if (live) {
      live.play("party");
      antic = "*does a goofy victory dance*";
    } else {
      antic = playMascotAntic(completeAvatar);
    }
    el("lesson-complete-line").textContent = `${closer}: ${antic} ${getLessonCompleteLine(score, total)}`;
  } else {
    completeAvatar.hidden = true;
    el("lesson-complete-line").textContent = getLessonCompleteLine(score, total);
  }

  const starRow = el("lesson-complete-stars");
  starRow.hidden = false;
  const earned = starsForScore(score, total);
  [...starRow.children].forEach((star) => star.classList.remove("star--filled"));
  void starRow.offsetWidth; // force reflow so the pop animation replays on repeat completions
  [...starRow.children].forEach((star, idx) => {
    if (idx < earned) star.classList.add("star--filled");
  });

  const paceFailed = !!rewardInfo.pace && !rewardInfo.pace.passed && rewardInfo.pace.outcome !== "replay";
  el("lesson-complete-score").textContent = paceFailed
    ? t("pace.scoreLine", { s: score, t: total })
    : t("recap.completeScore", { s: score, t: total });
  renderPaceResult(rewardInfo.pace, total);

  if (newlyUnlocked.length > 0) {
    const badgeNames = newlyUnlocked.map((b) => `${b.emoji} ${badgeLabel(b.id)}`).join(", ");
    el("lesson-complete-score").textContent += t("recap.newBadge", { names: badgeNames });
  }

  renderCompleteRewards(rewardInfo);
  renderLessonSummary();
  wireSaveRecapButton(score, total);

  if (session.profile.features.mascots && !paceFailed) launchConfetti();

  el("lesson-chat-about-it-btn").innerHTML = session.profile.features.mascots
    ? `${iconSvg("message-circle")} ${t("lesson.chatAboutMascots")}`
    : `${iconSvg("message-circle")} ${t("lesson.chatAboutPlain")}`;
  el("lesson-chat-about-it-btn").onclick = () => {
    if (onChatAboutItCallback) {
      // What "today's words" means per tier: the word bank, the sentence
      // bank, or (for grammar lessons) each question's correct answer.
      // Daily practice has no `currentLesson.words/sentences/questions` (it is a
      // synthetic session), so its words come from the queue it just ran.
      let words;
      if (isDailyPractice) words = currentQueue.map(getItemLabel);
      else if (currentLesson.words) words = currentLesson.words.map((w) => w.en);
      else if (currentLesson.sentences) words = currentLesson.sentences.map((s) => s.en);
      else words = currentLesson.questions.map((q) => q.options[q.correct]);
      onChatAboutItCallback({ label: currentLesson.label, words });
    }
  };
}

// One line under the score saying what the attempt means: passed and when the
// review comes, mastered, or how many are needed to pass next time.
function renderPaceResult(pace, total) {
  let line = el("lesson-complete-pace");
  if (!line) {
    line = document.createElement("p");
    line.id = "lesson-complete-pace";
    line.className = "pace-result";
    el("lesson-complete-score").after(line);
  }
  if (!pace) {
    line.hidden = true;
    return;
  }
  const need = passMark(total);
  const key = {
    "passed-new": "pace.resultPassed",
    "failed-new": "pace.resultFailed",
    "review-passed": pace.mastered ? "pace.resultMastered" : "pace.resultReviewPassed",
    "review-failed": "pace.resultReviewFailed",
    replay: "pace.resultReplay",
  }[pace.outcome];
  line.textContent = t(key, { need, total });
  line.classList.toggle("pace-result--fail", !pace.passed && pace.outcome !== "replay");
  line.hidden = false;
}

// Reward callout on the complete screen: the screen time just earned, the
// running totals, and — the big one — the module bonus the moment the last
// lesson of the tier is first completed.
function renderCompleteRewards({ rewards, isFirstCompletion, bonusJustEarned, pace }) {
  const box = el("lesson-complete-rewards");
  if (!rewards) {
    box.hidden = true;
    return;
  }

  box.innerHTML = "";

  const timeLine = document.createElement("p");
  timeLine.className = "rewards-row";
  timeLine.innerHTML = iconSvg("timer");
  timeLine.append(pace && pace.outcome === "failed-new"
    ? t("pace.rewardOnPass", { x: perLessonPhrase(rewards) })
    : isFirstCompletion
      ? t("rewards.completeTime1", { x: perLessonPhrase(rewards), y: earnedPhrase(rewards) })
      : t("rewards.completeTime2", { y: earnedPhrase(rewards) }));
  box.appendChild(timeLine);

  if (bonusJustEarned) {
    const bonusLine = document.createElement("p");
    bonusLine.className = "rewards-row rewards-row--bonus rewards-row--earned";
    bonusLine.innerHTML = iconSvg("gift");
    bonusLine.append(t("rewards.completeBonus", { x: bonusPhrase(rewards) }));
    box.appendChild(bonusLine);
  } else {
    const towardLine = document.createElement("p");
    towardLine.className = "rewards-row";
    towardLine.innerHTML = iconSvg("book-open");
    towardLine.append(t("rewards.completeToward", { a: rewards.lessonsCompleted, b: rewards.totalLessons, x: bonusPhrase(rewards) }));
    box.appendChild(towardLine);
  }

  box.hidden = false;
}

// A random playful "antic" the mascot performs on the completion screen — a
// spin, a jump, a wobbly backflip. The CSS class drives the motion; the
// returned text is the matching action shown in the speech bubble, so what the
// child SEES and READS agree. A fresh pick each time keeps it a little surprise.
const MASCOT_ANTICS = [
  { cls: "antic-spin", action: "*does a big happy spin*" },
  { cls: "antic-jump", action: "*bounces up and down*" },
  { cls: "antic-wiggle", action: "*wiggles like jelly*" },
  { cls: "antic-tada", action: "*strikes a superhero pose*" },
  { cls: "antic-flip", action: "*does a wobbly backflip*" },
];

function playMascotAntic(avatarEl) {
  for (const a of MASCOT_ANTICS) avatarEl.classList.remove(a.cls);
  void avatarEl.offsetWidth; // reflow so the animation replays on repeat completions
  const pick = MASCOT_ANTICS[Math.floor(Math.random() * MASCOT_ANTICS.length)];
  avatarEl.classList.add(pick.cls);
  return pick.action;
}

// Celebration confetti when a lesson finishes on the mascot tiers — pure
// DOM + CSS, no library. Skipped entirely for users who prefer reduced
// motion.
function launchConfetti() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#7CC8EA", "#EDEBE6", "#8492A8", "#14213D", "#7CC8EA", "#B9E1F3"];
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = `${2 + Math.random() * 1.6}s`;
    piece.style.animationDelay = `${Math.random() * 0.5}s`;
    document.body.appendChild(piece);
    piece.addEventListener("animationend", () => piece.remove());
  }
}

// Aggregates the finished run per ITEM (a word/sentence appears in 2-3
// different question types): "knew" = every question about it answered
// correctly, "practice" = missed at least once. Shared by the on-screen
// recap and the Drive export.
function summarizeRun() {
  const byItem = new Map();
  for (const q of currentQueue) {
    const label = getItemLabel(q);
    let entry = byItem.get(label);
    if (!entry) {
      entry = {
        label,
        translation: getItemTranslation(q),
        answer: getSpokenAnswer(q),
        explain: q.mcq && q.mcq.explain ? q.mcq.explain : null,
        anyWrong: false,
      };
      byItem.set(label, entry);
    }
    if (!q.wasCorrect) entry.anyWrong = true;
  }
  return {
    knew: [...byItem.values()].filter((e) => !e.anyWrong),
    practice: [...byItem.values()].filter((e) => e.anyWrong),
  };
}

// Plain-text version of the recap, exported to the user's visible Google
// Drive as a Google Doc via the 💾 button on the complete screen.
function buildRecapText(score, total) {
  const { knew, practice } = summarizeRun();
  const lines = [];
  lines.push(`Lesson recap`);
  lines.push(`Student: ${session.displayName}`);
  lines.push(`Lesson: ${currentLesson.label} (${session.profile.displayName})`);
  lines.push(`Date: ${todayLocalDateString()}`);
  lines.push(`Score: ${score} / ${total} (${"⭐".repeat(starsForScore(score, total)) || "—"})`);
  lines.push("");
  if (knew.length) {
    lines.push(`✅ Knew these:`);
    for (const e of knew) {
      lines.push(e.translation ? `  • ${e.label} — ${e.translation}` : `  • ${e.answer}`);
    }
    lines.push("");
  }
  if (practice.length) {
    lines.push(`🔁 Practice again:`);
    for (const e of practice) {
      if (e.translation) lines.push(`  • ${e.label} — ${e.translation}`);
      else if (e.explain) lines.push(`  • ${e.answer} — ${e.explain}`);
      else lines.push(`  • ${e.answer}`);
    }
    lines.push("");
  }
  lines.push(
    practice.length === 0
      ? "🎉 Perfect run — every single one!"
      : `💪 Finished the whole lesson — ${practice.length} item(s) to catch next time.`
  );
  return lines.join("\n");
}

function wireSaveRecapButton(score, total) {
  const btn = el("lesson-save-recap-btn");
  btn.disabled = false;
  btn.innerHTML = `${iconSvg("save")} ${t("lesson.saveRecap")}`;
  btn.onclick = async () => {
    btn.disabled = true;
    btn.innerHTML = `${iconSvg("save")} ${t("lesson.saving")}`;
    const title = `Engleza Familie — ${session.displayName} — ${currentLesson.label} — ${todayLocalDateString()}`;
    try {
      await saveRecapToDrive(session.accessToken, title, buildRecapText(score, total));
      btn.innerHTML = `${iconSvg("circle-check")} ${t("lesson.saved")}`;
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = `${iconSvg("save")} ${t("lesson.saveRetry")}`;
      const scopeHint = err.status === 403 ? t("lesson.saveScopeHint") : "";
      el("lesson-complete-score").textContent += " ⚠️" + t("lesson.saveErr") + scopeHint;
    }
  };
}

// End-of-lesson recap on screen. Kids tiers show the Romanian meaning per
// item; grammar tiers show the correct answer, plus the explanation on
// missed ones.
function renderLessonSummary() {
  const usesMascots = session.profile.features.mascots;
  const { knew, practice } = summarizeRun();

  const summary = el("lesson-summary");
  summary.innerHTML = "";

  const heading = document.createElement("h3");
  heading.className = "lesson-summary-heading";
  heading.innerHTML = `${iconSvg("clipboard-list")} ${usesMascots ? t("recap.headingMascot") : t("recap.headingPlain")}`;
  summary.appendChild(heading);

  // Show the EXERCISE score here too, so it never seems to disagree with the
  // word groups below. A word appears in a few exercises, so "2 words to
  // practice" and, say, "13/16 exercises" are both true — spelling out the
  // exercise count removes the confusion.
  const exerciseTotal = currentQueue.length;
  const exerciseCorrect = currentQueue.filter((q) => q.wasCorrect).length;
  const sub = document.createElement("p");
  sub.className = "lesson-summary-sub";
  sub.textContent = t("recap.sub", { c: exerciseCorrect, t: exerciseTotal });
  summary.appendChild(sub);

  function addGroup(titleText, cssClass, entries, showExplain) {
    if (entries.length === 0) return;
    const group = document.createElement("div");
    group.className = `lesson-summary-group ${cssClass}`;
    const title = document.createElement("p");
    title.className = "lesson-summary-title";
    title.innerHTML = titleText; // trusted: literal strings with an inline icon
    group.appendChild(title);
    for (const entry of entries) {
      const row = document.createElement("p");
      row.className = "lesson-summary-row";
      if (entry.translation) {
        row.textContent = `${entry.label}  —  ${entry.translation}`;
      } else if (showExplain && entry.explain) {
        row.textContent = `${entry.answer} — ${entry.explain}`;
      } else {
        row.textContent = entry.answer;
      }
      group.appendChild(row);
    }
    summary.appendChild(group);
  }

  addGroup(
    `${iconSvg("circle-check")} ${usesMascots ? t("recap.knewMascot") : t("recap.knewPlain")}`,
    "lesson-summary-group--knew",
    knew,
    false
  );
  addGroup(
    `${iconSvg("rotate-cw")} ${usesMascots ? t("recap.practiceMascot", { n: practice.length }) : t("recap.practicePlain")}`,
    "lesson-summary-group--practice",
    practice,
    true
  );

  const cheer = document.createElement("p");
  cheer.className = "lesson-summary-cheer";
  cheer.textContent = practice.length === 0
    ? t("recap.cheerPerfect")
    : t("recap.cheerSolid", { n: practice.length });
  summary.appendChild(cheer);

  summary.hidden = false;
}
