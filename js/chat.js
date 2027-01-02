import { sendChatMessage, syncProgress } from "./worker-client.js";
import { saveState } from "./drive.js";
import { SCENARIOS } from "./scenarios-client.js";
import { getScenarioLesson } from "./scenario-lessons.data.js";
import { PHRASEBANK } from "./phrasebank.data.js";
import { initDocumentsUi, refreshDocumentsSummary } from "./documents-ui.js";
import { BADGES, updateGamificationAfterTurn, badgeLabel } from "./gamification.js";
import { gamificationWithRewards } from "./rewards.js";
import { iconSvg } from "./icons.js";
import { t } from "./i18n.js";
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  isTtsMuted,
  setTtsMuted,
  getVoiceGenderPreference,
  setVoiceGenderPreference,
  learnerVoiceKey,
  initVoiceInput,
  startListening,
  stopListening,
  speak,
  speakLines,
} from "./voice.js";
import { buildWeeklyPlan, weeklyPlanItemHtml } from "./weekly-plan.js";
import { isSuperAdmin } from "./my-family.js";

const ROLLING_WINDOW_SIZE = 10; // messages (not turns) sent to the Worker each request
const MAX_STORED_TURNS = 20; // messages kept in Drive before older ones are dropped

// The three Socatei. Exported so js/lessons.js draws the same faces without a
// second copy of the list drifting out of sync.
export const MASCOT_NAMES = ["Bobo", "Fizz", "Sushi"];

// Who a child can pick in chat: the three plus the four lesson teachers. A
// guest (Maki, Otto, Rex, Spike) leads every reply; the Worker adds them to the
// cast when they are chosen (mascotInstruction in the Worker).
const CHAT_CAST = [...MASCOT_NAMES, "Maki", "Otto", "Rex", "Spike"];

const MASCOT_AVATARS = {
  Bobo: { emoji: "🦫", img: "assets/socatei/bobo-face.png" },
  Fizz: { emoji: "🐿️", img: "assets/socatei/fizz-face.png" },
  Sushi: { emoji: "🐱", img: "assets/socatei/sushi-face.png" }, // the only cat among the two weasels
  Maki: { emoji: "🐈‍⬛", img: "assets/mascot/maki-chip.webp" },
  Otto: { emoji: "🦦", img: "assets/mascot/otto-chip.webp" },
  Rex: { emoji: "🐰", img: "assets/mascot/rex-chip.webp" },
  Spike: { emoji: "🦔", img: "assets/mascot/spike-chip.webp" },
};

// Which Socatei the child wants to see/hear talk. A reply is always two lines,
// now drawn from three characters, so the preference is sent to the Worker too
// (it pins the chosen one into every reply) AND applied here as a render/speak
// filter — switching mid-conversation stays instant and loses no history.
const MASCOT_PREFERENCE_KEY = "engleza-familie-mascot-preference"; // a name, or "both" for all three

// Exported: js/lessons.js reuses the same preference so choosing a mascot in
// either screen (chat or lessons) stays consistent across both.
// "both" is kept as the all-of-them value rather than renamed to "all" so that
// preferences already saved in a child's browser keep working.
// The "All" choice is gone (v118): the child picks ONE teacher. A missing or
// old "both" value falls back to Bobo, the first of the cast.
export function getMascotPreference() {
  const pref = localStorage.getItem(MASCOT_PREFERENCE_KEY);
  return pref && pref !== "both" ? pref : "Bobo";
}

// Chat's view of the shared preference: a lesson-only teacher (Maki, Otto,
// Rex, Spike) isn't in the chat cast, so chat then shows all three.
function chatMascotPreference() {
  const pref = getMascotPreference();
  return CHAT_CAST.includes(pref) ? pref : "Bobo";
}

export function setMascotPreference(pref) {
  localStorage.setItem(MASCOT_PREFERENCE_KEY, pref);
}

// Kid-appropriate TTS tuning — a single playful voice via pitch/rate, not the
// adult gender dropdown (which frames a professional roleplay counterpart,
// not a cartoon mascot). Exported: js/lessons.js reuses the same tuning so
// the lesson screens sound consistent with free-chat.
export const KIDS_VOICE_OPTIONS = { pitch: 1.35, rate: 1.05, voice: "bobo" };

// Per-mascot voices, in the spirit of the hyperactive possum-brothers energy
// the characters are inspired by: Bobo is squeaky-high and fast (the
// impulsive one), Fizz is lower and a touch slower (the nervous one). The
// Web Speech API has no true character voices, so pitch/rate contrast on the
// same base voice is how the two stay audibly distinct. Exported for
// js/lessons.js so exercises use the same two voices.
// Bobo capped at 1.45 — pitches beyond ~1.5 make Windows' local SAPI voices
// stutter and sound broken (reported on the family laptop), and 1.45 vs 1.15
// keeps the two audibly distinct.
// Sushi sits between the two in pitch but is the fastest talker — she's the
// theatrical one, and rate is what keeps her distinct from Bobo without going
// near the 1.5 ceiling that breaks Windows' local SAPI voices.
// `voice` is the LOGICAL key sent to the Worker's /tts route (js/voice.js
// → /tts); pitch/rate are only used by the browser-engine fallback. Maki reuses
// Sushi's voice (per design), and the Worker maps each key to a real voice id.
export const MASCOT_VOICES = {
  Bobo: { pitch: 1.45, rate: 1.1, voice: "bobo" },
  Fizz: { pitch: 1.15, rate: 0.98, voice: "fizz" },
  Sushi: { pitch: 1.25, rate: 1.2, voice: "sushi" },
  Maki: { pitch: 1.3, rate: 1.0, voice: "maki" },
  Otto: { pitch: 1.05, rate: 0.95, voice: "otto" },
  Rex: { pitch: 1.4, rate: 1.15, voice: "rex" },
  Spike: { pitch: 1.1, rate: 1.05, voice: "spike" },
};

function parseMascotLines(text) {
  return text
    .split("\n")
    .map((line) => line.match(/^(Bobo|Fizz|Sushi|Maki|Otto|Rex|Spike):\s*(.*)$/))
    .filter(Boolean)
    .map((match) => ({ name: match[1], line: match[2] }));
}

// The two lines in a reply come from a cast of three, so filtering to one name
// can legitimately match nothing. Falling back to the whole reply means the
// child sees SOMETHING rather than an empty bubble — a silent reply would look
// like the app broke.
function visibleMascotLines(parsed) {
  const preference = chatMascotPreference();
  if (preference === "both") return parsed;
  const picked = parsed.filter((p) => p.name === preference);
  return picked.length ? picked : parsed;
}

let session = null; // { accessToken, userEmail, displayName, fileId, state, profile, lessonWordList }
let currentScenarioId = null; // null = free conversation
let listenersInitialized = false; // guards one-time listener attachment across repeated initChat calls

// Adult "Writing" mode (Business English only). A stateless, one-shot editor:
// the learner pastes a draft email/message, we send ONE standalone request to
// the same Worker /chat endpoint (no scenario, no conversation history) framed
// as an editing task, and show the polished version plus a few notes. It is
// deliberately independent of role-play history — switching modes never mixes
// the two — so no Worker change is needed to ship it.
let writingMode = false;
let defaultChatPlaceholder = ""; // captured from the i18n'd input so toggling back restores it
let debriefInFlight = false; // guards against a second Debrief while one is running
// Adult (Business) screens inside the chat screen: "home" (three choices),
// "scenarios" (the library), "chat" (a role-play or free conversation) and
// "writing" (Improve a text). Kids/teen never use it (stays null).
let adultView = null;
let writingTone = ""; // "" keep the tone | "formal" | "friendly"

// Adult toolkit: exactly ONE panel is open at a time (phrases / progress /
// documents), never several stacked over the chat. On desktop it shows in the
// side rail (header buttons act as tabs); on phones it opens as an overlay with
// a close button. `null` = nothing open.
let activePanel = null;
const ADULT_PANELS = { phrases: "phrasebank-panel", progress: "progress-pro-panel", documents: "scenario-documents" };
const ADULT_TAB_BTNS = { phrases: "phrasebank-btn", progress: "progress-pro-btn", documents: "documents-btn" };

// Keep this as a single user message (the Worker takes no system override from
// the client). Explicit output shape so the reply is consistent and copyable.
const WRITING_TONE_LINES = {
  formal: " Make the tone more formal and polished than the original.",
  friendly: " Make the tone warmer and friendlier than the original, while staying professional.",
};
const WRITING_EDITOR_PROMPT = (draft, tone = "") =>
  `You are a professional Business English editor. Improve the text below for a work context: fix grammar and spelling, make the tone professional and natural, and keep it concise.${WRITING_TONE_LINES[tone] || " Keep the writer's own tone."} Do not invent facts or add content the writer did not imply.\n\nReply in exactly this plain-text format, with no markdown symbols:\n\nPOLISHED VERSION\n<the improved text, ready to paste>\n\nNOTES\n- <one short note on a key change>\n- <another>\n- <another, only if useful>\n\nText to improve:\n"""\n${draft}\n"""`;

// Debrief: a coaching review of the learner's English across a finished
// role-play. Sent the same stateless way — the transcript is embedded in one
// message; the Worker needs no awareness of the feature.
// The cue that lets the practice partner speak FIRST when a role-play starts.
// Every scenario prompt in the Worker says "open the scene in character", but a
// conversation has to begin with a user message, so this hidden one is sent and
// kept in history (role: user, hidden: true) without ever being shown.
const OPENER_CUE =
  "[The learner has read the scenario brief and is ready. Start the role-play now: open the scene in character with your first line, exactly as the scenario describes. Do not mention this note.]";

// Adult wording for the monthly limit (the Worker's own text talks to children).
const ADULT_LIMIT_REACHED = "You've reached this month's practice limit. It resets at the start of next month.";
const LIMIT_NEAR = "Heads up — you're close to this month's practice limit.";

const DEBRIEF_PROMPT = (transcript, lastFocus) =>
  `You are a supportive Business English coach. Below is a transcript of a role-play practice conversation between the learner ("You") and a practice partner ("Partner"). Assess ONLY the learner's English — the "You" lines — using the Partner lines just as context. This is a coaching scorecard, not a chat: be concise and specific.\n\nScore each 1-5 (5 = excellent) based only on this conversation. Reply in exactly this plain-text format, with no markdown symbols:\n\nSCORECARD\nFluency: X/5 — <4-6 word reason>\nProfessionalism: X/5 — <4-6 word reason>\nVocabulary: X/5 — <4-6 word reason>\n\nBETTER PHRASINGS\n- <something they said> -> <a more native, professional version>\n- <another> -> <better>\n- <another> -> <better>\n\nONE THING TO WORK ON\n- <a single, concrete focus for next time>${
    lastFocus
      ? `\n\nSINCE LAST TIME\n- <one short line: did the learner improve on their previous focus, "${lastFocus.replace(/"/g, "'")}"? Judge only from this conversation; if it doesn't show, say so>`
      : ""
  }\n\nTranscript:\n"""\n${transcript}\n"""`;

function el(id) {
  return document.getElementById(id);
}

// Escape text before it goes into an innerHTML template, so content (phrase
// text, a register value) can never inject markup. Used where building a node
// per item via textContent would be too noisy.
function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Null-safe visibility toggle. A stale cached index.html (old HTML + newer JS)
// must never crash the whole app by setting `.hidden` on a missing element —
// that was the "Cannot set properties of null" failure. Everything that shows/
// hides an optional adult control goes through this.
function elHidden(id, hidden) {
  const e = el(id);
  if (e) e.hidden = hidden;
}

// Open one adult tool panel (or close it). Guarantees a single panel at a time:
// opening one hides the others, tapping the active one again closes it. Keeps
// the header tab buttons and the mobile overlay/close button in sync.
function setActivePanel(name) {
  activePanel = activePanel === name ? null : name;

  if (activePanel === "progress") renderProgressPro(); // refresh live numbers on open

  for (const [key, panelId] of Object.entries(ADULT_PANELS)) {
    elHidden(panelId, key !== activePanel);
  }
  // The documents manager's own upload sub-panel: open it with the panel, so
  // "Documents" lands straight on the uploader rather than a bare summary.
  if (activePanel === "documents") {
    const dp = el("scenario-documents-panel");
    const manage = el("scenario-documents-manage-btn");
    if (dp && dp.hidden && manage && !manage.hidden) manage.click();
  }

  for (const [key, btnId] of Object.entries(ADULT_TAB_BTNS)) {
    const b = el(btnId);
    if (b) b.classList.toggle("tool-tab--active", key === activePanel);
  }

  const rail = el("adult-rail");
  if (rail) rail.classList.toggle("adult-rail--open", activePanel !== null);
  // On phones a tool panel is its OWN view, not a pop-up over the chat: this
  // flag lets the CSS hide the chat surface while a panel is open, so the
  // screen is either "chat" or "a tool", never both stacked.
  const screen = el("screen-chat");
  if (screen) screen.classList.toggle("adult-panel-open", activePanel !== null);
  elHidden("rail-close", activePanel === null);

  // Always collapse the mobile Tools menu after a choice.
  elHidden("tools-menu", true);
  const tb = el("tools-btn");
  if (tb) tb.setAttribute("aria-expanded", "false");
}

export function initChat({ accessToken, userEmail, displayName, fileId, state, profile, lessonWordList, onBackToLessons }) {
  session = { accessToken, userEmail, displayName, fileId, state, profile, lessonWordList: lessonWordList || null };

  rerenderChatLog();
  renderBudgetIndicator();

  // Attached once per page lifetime — chat.js/lessons.js now navigate back
  // and forth (initChat can be called more than once per session), and
  // inline-arrow listeners would otherwise accumulate duplicate handlers on
  // every re-entry. All handlers read the live `session`/`profile` closure
  // variables, so re-attaching on later calls is unnecessary, not just safe.
  if (!listenersInitialized) {
    listenersInitialized = true;

    defaultChatPlaceholder = el("chat-input").placeholder;

    el("chat-send").addEventListener("click", handleSend);
    el("chat-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    });
    el("chat-mode-roleplay").addEventListener("click", () => setWritingMode(false));
    el("chat-mode-writing").addEventListener("click", () => setWritingMode(true));
    el("debrief-btn").addEventListener("click", handleDebrief);
    el("adult-finish-btn").addEventListener("click", handleDebrief);
    el("adult-back-btn").addEventListener("click", () => {
      if (adultView === "writing") setWritingMode(false);
      showAdultView("home");
    });
    document.querySelectorAll(".writing-tone-btn").forEach((b) =>
      b.addEventListener("click", () => {
        writingTone = b.dataset.tone || "";
        document.querySelectorAll(".writing-tone-btn").forEach((x) => {
          const on = x === b;
          x.classList.toggle("writing-tone-btn--active", on);
          x.setAttribute("aria-pressed", String(on));
        });
      })
    );
    renderPhrasebank();
    // Header tab buttons (desktop) and the mobile Tools items all open the SAME
    // single panel through setActivePanel — one open at a time, no overlap.
    el("phrasebank-btn").addEventListener("click", () => setActivePanel("phrases"));
    el("progress-pro-btn").addEventListener("click", () => setActivePanel("progress"));
    el("documents-btn").addEventListener("click", () => setActivePanel("documents"));
    el("tools-phrases").addEventListener("click", () => setActivePanel("phrases"));
    el("tools-progress").addEventListener("click", () => setActivePanel("progress"));
    el("tools-documents").addEventListener("click", () => setActivePanel("documents"));
    el("tools-debrief").addEventListener("click", () => {
      elHidden("tools-menu", true);
      handleDebrief();
    });
    // The overlay close button (mobile) closes whatever panel is open.
    el("rail-close").addEventListener("click", () => { if (activePanel) setActivePanel(activePanel); });

    // Mobile "Tools" drop-down toggle.
    el("tools-btn").addEventListener("click", () => {
      const m = el("tools-menu");
      m.hidden = !m.hidden;
      el("tools-btn").setAttribute("aria-expanded", String(!m.hidden));
    });
    el("debug-data-btn").addEventListener("click", () => {
      const output = el("debug-data-output");
      if (!output.hidden) {
        output.hidden = true;
        return;
      }
      output.textContent = JSON.stringify(session.state, null, 2);
      output.hidden = false;
    });
    el("gamification-badges-btn").addEventListener("click", () => {
      const panel = el("gamification-badges-panel");
      panel.hidden = !panel.hidden;
    });
    initVoiceUi();

    for (const pref of CHAT_CAST) {
      el(`mascot-select-${pref.toLowerCase()}`).addEventListener("click", () => {
        setMascotPreference(pref);
        updateMascotSelectUi();
        rerenderChatLog();
      });
    }
  }

  el("back-to-lessons-btn").hidden = !profile.features.lessons;
  // Chat-first tiers frame the same button as the way INTO exercises rather
  // than the way back to a lesson menu they started from.
  el("back-to-lessons-btn").innerHTML = profile.features.chatFirst
    ? `${iconSvg("notebook-pen")} ${t("header.exercises")}`
    : `${iconSvg("notebook-pen")} ${t("header.lessons")}`;
  el("back-to-lessons-btn").onclick = () => {
    if (onBackToLessons) onBackToLessons();
  };

  // Profile-dependent UI that must be recomputed on every call (not just the
  // first) — a user can sign out and pick a different profile without a full
  // page reload, so this can't live behind the one-time listener guard above.
  el("mascot-select-bar").hidden = !profile.features.mascots;
  if (profile.features.mascots) updateMascotSelectUi();
  el("voice-gender-select").hidden = !isSpeechSynthesisSupported() || profile.features.mascots;
  elHidden("tools-voice", !isSpeechSynthesisSupported() || !profile.features.scenarios);
  // Kids don't need the technical debug button cluttering their header —
  // the parent still has it on their own (adult) profile.
  // Adults other than the admins don't need it either.
  el("debug-data-btn").hidden = profile.features.mascots || (profile.features.scenarios && !isSuperAdmin(userEmail));

  if (profile.features.scenarios) {
    elHidden("chat-mode-toggle", false);
    elHidden("phrasebank-btn", false); // desktop tab; hidden on mobile via CSS
    elHidden("progress-pro-btn", false);
    elHidden("tools-btn", false); // mobile: collapses the tool buttons
    elHidden("scenario-select-wrap", false);
    initScenarioSelect();
    ensurePinnedBrief();
    // Always start a (re)entered chat in role-play mode, never stuck in a
    // leftover writing session from a previous visit. (setWritingMode also
    // sets the Debrief button's visibility.)
    setWritingMode(false);
    renderProgressPro();
    // One panel at a time. On desktop the rail shows Phrases by default (so it
    // isn't empty); on phones nothing opens until the member taps a tool.
    // Nothing open until the member picks a tool (the rail only appears then).
    activePanel = null;
    setActivePanel(null);
  } else {
    elHidden("chat-mode-toggle", true);
    elHidden("scenario-select-wrap", true);
    elHidden("debrief-btn", true);
    elHidden("phrasebank-btn", true);
    elHidden("phrasebank-panel", true);
    elHidden("progress-pro-btn", true);
    elHidden("progress-pro-panel", true);
    elHidden("documents-btn", true);
    elHidden("tools-btn", true);
    elHidden("tools-menu", true);
    elHidden("rail-close", true);
    activePanel = null;
    currentScenarioId = null;
    writingMode = false;
  }

  if (profile.features.documents) {
    // The documents panel's visibility is owned by setActivePanel (one panel at
    // a time) — only the tab button is shown here.
    elHidden("documents-btn", false);
    initDocumentsUi({
      userEmail: session.userEmail,
      getScenarioId: () => currentScenarioId,
      getScenarioLabel: () =>
        currentScenarioId ? SCENARIOS.find((s) => s.id === currentScenarioId).label : "Free conversation",
      onSaved: (scenarioId, entry) => {
        session.state.documentContext = session.state.documentContext || {};
        session.state.documentContext[scenarioId] = entry;
        saveState(session.accessToken, session.fileId, session.state);
        refreshDocumentsSummary(entry);
        appendSystemNotice(`Documents saved for ${SCENARIOS.find((s) => s.id === scenarioId).label}: ${entry.files.map((f) => f.filename).join(", ")}`);
      },
    });
    refreshDocumentsSummary((session.state.documentContext || {})[currentScenarioId]);
  } else {
    elHidden("scenario-documents", true);
    elHidden("documents-btn", true);
  }

  // Adult (Business) menu tidy-up: the parent-only "View child's progress" is
  // already a bottom-nav tab ("Părinte"), and "Levels" is kid wording — relabel
  // the exit to "Profiles" so the adult header reads as a pro tool, not a
  // kid's. Scoped to the adult profile; kids/teen keep their own labels.
  if (profile.features.scenarios) {
    const hb = el("home-btn");
    if (hb) hb.innerHTML = `${iconSvg("home")} Profiles`;
  }

  if (profile.features.gamification) {
    el("gamification-bar").hidden = false;
    el("gamification-badges-btn").hidden = false;
    renderGamificationBar();
    renderBadgesPanel();
  } else {
    el("gamification-bar").hidden = true;
    el("gamification-badges-btn").hidden = true;
    el("gamification-badges-panel").hidden = true;
  }

  if (profile.features.scenarios) {
    showAdultView("home");
  } else {
    adultView = null;
    el("screen-chat").removeAttribute("data-adult-view");
    elHidden("adult-nav", true);
    elHidden("adult-finish-row", true);
    elHidden("writing-tone", true);
    elHidden("home-btn", false); // the adult screens hide it; kids/teen always have it
  }
}

// ---------- Adult screens ----------

function showAdultView(view) {
  adultView = view;
  const screen = el("screen-chat");
  screen.setAttribute("data-adult-view", view);
  if (activePanel) setActivePanel(activePanel); // a tool panel never outlives its screen
  hideBanner();

  const inConversation = view === "chat" || view === "writing";
  elHidden("adult-nav", view === "home");
  elHidden("tools-btn", !inConversation);
  elHidden("tools-menu", true);
  elHidden("home-btn", view !== "home");
  elHidden("adult-finish-row", view !== "chat");
  elHidden("writing-tone", view !== "writing");
  el("tools-btn").setAttribute("aria-expanded", "false");

  const title = el("adult-nav-title");
  if (view === "scenarios") title.textContent = "Practise a conversation";
  else if (view === "writing") title.textContent = "Improve a text";
  else if (view === "chat") {
    const sc = currentScenarioId && SCENARIOS.find((s) => s.id === currentScenarioId);
    title.textContent = sc ? sc.label : "Free conversation";
  }

  if (view === "home") renderAdultHome();
  else if (view === "scenarios") renderScenarioLibrary();
}

function adultCard({ icon, title, sub, onClick, extraClass = "" }) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `adult-card ${extraClass}`.trim();
  b.innerHTML = `${icon ? iconSvg(icon) : ""}<span class="adult-card-text"><span class="adult-card-title"></span><span class="adult-card-sub"></span></span>`;
  b.querySelector(".adult-card-title").textContent = title;
  b.querySelector(".adult-card-sub").textContent = sub;
  b.addEventListener("click", onClick);
  return b;
}

function renderAdultHome() {
  const log = el("chat-log");
  log.innerHTML = "";
  const name = (session.displayName || "").split(" ")[0];
  const returning = ((session.state.progress && session.state.progress.totalTurns) || 0) > 0;
  const wrap = document.createElement("div");
  wrap.className = "adult-home";
  const h = document.createElement("h2");
  h.className = "adult-home-title";
  h.textContent = `${returning ? "Welcome back" : "Welcome"}${name ? `, ${name}` : ""}`;
  const sub = document.createElement("p");
  sub.className = "adult-home-sub";
  sub.textContent = "What would you like to do?";
  wrap.append(h, sub);

  const main = document.createElement("div");
  main.className = "adult-home-cards";
  main.append(
    adultCard({
      icon: "message-circle",
      title: "Practise a conversation",
      sub: `${SCENARIOS.length} work situations, with a coach`,
      onClick: () => showAdultView("scenarios"),
    }),
    adultCard({ icon: "pencil", title: "Improve a text", sub: "Polish an email or a message", onClick: openWriting }),
    adultCard({
      icon: "chart-column",
      title: "My progress",
      sub: "Coach scores and what to work on",
      onClick: () => setActivePanel("progress"),
    })
  );
  wrap.append(main);

  // Continue: the scenario the member was last in, with their current focus.
  const lastId = session.state.lastScenarioId;
  const last = lastId && SCENARIOS.find((s) => s.id === lastId);
  if (last) {
    const focus = (storedDebriefs().slice(-1)[0] || {}).focus;
    const label = document.createElement("p");
    label.className = "adult-home-label";
    label.textContent = "Continue";
    wrap.append(
      label,
      adultCard({
        icon: "play",
        title: last.label,
        sub: focus ? `Working on: ${focus}` : "Pick up where you left off",
        onClick: () => enterScenario(last.id),
        extraClass: "adult-card--row",
      })
    );
  }

  const freeLabel = document.createElement("p");
  freeLabel.className = "adult-home-label";
  freeLabel.textContent = "Or just talk";
  wrap.append(
    freeLabel,
    adultCard({
      icon: "mic",
      title: "Free conversation",
      sub: "Any topic, with light corrections",
      onClick: () => enterScenario(null),
      extraClass: "adult-card--row",
    })
  );
  log.append(wrap);
  log.scrollTop = 0;
}

function renderScenarioLibrary() {
  const log = el("chat-log");
  log.innerHTML = "";
  const practiced = new Set((session.state.progress && session.state.progress.scenariosPracticed) || []);
  const wrap = document.createElement("div");
  wrap.className = "scenario-library";
  const byCategory = new Map();
  for (const s of SCENARIOS) {
    const cat = s.category || "Other";
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat).push(s);
  }
  for (const [cat, list] of byCategory) {
    const h = document.createElement("h3");
    h.className = "scenario-library-cat";
    h.textContent = cat;
    const grid = document.createElement("div");
    grid.className = "scenario-library-grid";
    for (const s of list) {
      const lesson = getScenarioLesson(s.id);
      const done = practiced.has(s.id);
      const card = adultCard({
        icon: done ? "circle-check" : null,
        title: s.label,
        sub: (lesson && lesson.goal) || "",
        onClick: () => enterScenario(s.id),
        extraClass: `scenario-card${done ? " scenario-card--done" : ""}`,
      });
      if (done) card.setAttribute("aria-label", `${s.label} (practised)`);
      grid.append(card);
    }
    wrap.append(h, grid);
  }
  log.append(wrap);
  log.scrollTop = 0;
}

// Open a scenario (or free conversation, id null) in the conversation screen.
// The same scenario keeps its conversation; another one asks first if there
// is a conversation to lose (handleScenarioChange).
function enterScenario(id) {
  const same = (id || null) === (currentScenarioId || null);
  if (writingMode) setWritingMode(false);
  if (same && learnerTurnCount() > 0) {
    showAdultView("chat");
    rerenderChatLog();
    const log = el("chat-log");
    log.scrollTop = log.scrollHeight;
    return;
  }
  const sel = el("scenario-select");
  if (sel) sel.value = id || "";
  const prevView = adultView;
  adultView = "chat"; // so handleScenarioChange renders for the conversation screen
  if (handleScenarioChange(id || null) === false) {
    adultView = prevView;
    return;
  }
  showAdultView("chat");
}

function openWriting() {
  setWritingMode(true);
  showAdultView("writing");
  el("chat-input").focus();
}

// "Copy polished version" under an Improve-a-text reply: copies just the text
// between POLISHED VERSION and NOTES (the whole reply if that shape is missing).
function addCopyPolishedButton(bubble, reply) {
  if (!bubble || !session.profile.features.scenarios) return;
  const m = String(reply).match(/POLISHED VERSION\s*\n([\s\S]*?)(?:\n\s*NOTES\b|$)/);
  const polished = (m ? m[1] : String(reply)).trim();
  if (!polished) return;
  const row = document.createElement("div");
  row.className = "writing-copy-row";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "phrase-act phrase-act--primary";
  btn.innerHTML = `${iconSvg("clipboard-list")} Copy polished version`;
  btn.addEventListener("click", () => copyPhrase(polished, btn));
  row.append(btn);
  bubble.after(row);
}

function initScenarioSelect() {
  const select = el("scenario-select");
  select.innerHTML = '<option value="">Free conversation</option>';
  // Group scenarios under their category as <optgroup> headers, in first-seen
  // order, so the picker reads as a library of professional moments.
  const byCategory = new Map();
  for (const scenario of SCENARIOS) {
    const cat = scenario.category || "Other";
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat).push(scenario);
  }
  for (const [category, list] of byCategory) {
    const group = document.createElement("optgroup");
    group.label = category;
    for (const scenario of list) {
      const opt = document.createElement("option");
      opt.value = scenario.id;
      opt.textContent = scenario.label;
      group.appendChild(opt);
    }
    select.appendChild(group);
  }
  select.value = session.state.lastScenarioId || "";
  currentScenarioId = select.value || null;

  // Assign (not addEventListener) so re-entering the chat doesn't stack a new
  // handler each time — that fired handleScenarioChange several times per change.
  select.onchange = () => handleScenarioChange(select.value || null);
}

function handleScenarioChange(scenarioId) {
  // Switching clears the conversation, so ask first when there is one — and
  // point at Debrief, which can't review it afterwards.
  if ((scenarioId || null) !== (currentScenarioId || null) && learnerTurnCount() > 0) {
    const nextLabel = scenarioId ? SCENARIOS.find((s) => s.id === scenarioId).label : "Free conversation";
    const ok = window.confirm(
      `Switch to "${nextLabel}"?\n\nThis clears your current conversation. To get feedback on it first, tap Cancel, then Debrief.`
    );
    if (!ok) {
      const sel = el("scenario-select");
      if (sel) sel.value = currentScenarioId || "";
      return false;
    }
  }
  currentScenarioId = scenarioId;

  // New role-play context — clear the visible log and the rolling-window
  // source so old turns don't bleed into the new scene's framing.
  el("chat-log").innerHTML = "";
  session.state.conversation.recentTurns = [];

  // Deliberately NOT touched: conversation.summary / progress — those track
  // the learner's overall recurring mistakes across all practice, not any
  // one scenario.
  session.state.lastScenarioId = scenarioId;
  saveState(session.accessToken, session.fileId, session.state);

  const label = scenarioId
    ? SCENARIOS.find((s) => s.id === scenarioId).label
    : "Free conversation";

  // A scenario with a mini-lesson gets a short structured brief (goal, key
  // phrases, a tip, a warm-up) BEFORE the role-play starts — a cold "Starting…"
  // notice taught nothing. Scenarios without a lesson, and free conversation,
  // keep the plain notice.
  const lesson = scenarioId ? getScenarioLesson(scenarioId) : null;
  if (lesson) {
    renderScenarioLesson(label, lesson);
  } else if (!scenarioId) {
    // Free conversation: the welcome card, not an empty screen.
    maybeShowChatWelcome();
  } else {
    appendSystemNotice(`Starting: ${label}`);
    requestPartnerOpener();
  }

  refreshDocumentsSummary((session.state.documentContext || {})[scenarioId]);
  return true;
}

// The pre-role-play brief for a scenario. Rendered into the chat log so it reads
// as the opening of the scene; replaced by the normal conversation on the first
// message (see removeScenarioLesson, called from handleSend).
// Key-phrase rows with Hear / Use, shared by the full brief and the pinned one.
function scenarioPhrasesHtml(lesson) {
  return (lesson.phrases || [])
    .map(
      (p, i) =>
        `<li><span class="scenario-lesson-phrase">${escapeHtml(p.text)}</span>` +
        `<span class="phrase-reg phrase-reg--${escapeHtml(p.register || "neutral")}">${escapeHtml(p.register || "neutral")}</span>` +
        `<span class="phrase-actions"><button type="button" class="phrase-act" data-hear="${i}">${iconSvg("volume-2")} Hear</button>` +
        `<button type="button" class="phrase-act phrase-act--primary" data-use="${i}">${iconSvg("send")} Use</button></span></li>`
    )
    .join("");
}

function wireScenarioPhrases(card, lesson) {
  const list = lesson.phrases || [];
  card.querySelectorAll("[data-hear]").forEach((b) =>
    b.addEventListener("click", () => speak(list[Number(b.dataset.hear)].text))
  );
  card.querySelectorAll("[data-use]").forEach((b) =>
    b.addEventListener("click", () => usePhraseInChat(list[Number(b.dataset.use)].text))
  );
}

function renderScenarioLesson(label, lesson) {
  const log = el("chat-log");
  if (!log) return;
  const card = document.createElement("div");
  card.className = "scenario-lesson";

  const phrases = scenarioPhrasesHtml(lesson);

  card.innerHTML =
    `<div class="scenario-lesson-head">${iconSvg("graduation-cap")}<h3 class="scenario-lesson-title"></h3></div>` +
    `<p class="scenario-lesson-goal"></p>` +
    `<div class="scenario-lesson-block"><h4>${iconSvg("message-circle")} Key phrases</h4><ul class="scenario-lesson-phrases">${phrases}</ul></div>` +
    `<div class="scenario-lesson-block scenario-lesson-tip"><h4>${iconSvg("target")} Tip</h4><p class="scenario-lesson-tip-text"></p></div>` +
    `<div class="scenario-lesson-block scenario-lesson-warmup"><h4>${iconSvg("pencil")} Warm-up</h4><p class="scenario-lesson-warmup-text"></p></div>` +
    `<button type="button" class="btn scenario-lesson-start">${iconSvg("message-circle")} Start role-play</button>`;

  // Set all free-text fields as textContent, never HTML, so content can't inject
  // markup (consistent with the chat-welcome fix).
  card.querySelector(".scenario-lesson-title").textContent = label;
  card.querySelector(".scenario-lesson-goal").textContent = lesson.goal || "";
  card.querySelector(".scenario-lesson-tip-text").textContent = lesson.tip || "";
  card.querySelector(".scenario-lesson-warmup-text").textContent = lesson.warmup || "";

  wireScenarioPhrases(card, lesson);
  card.querySelector(".scenario-lesson-start").addEventListener("click", () => {
    removeScenarioLesson();
    ensurePinnedBrief(true);
    appendSystemNotice(`Starting: ${label}`);
    requestPartnerOpener();
    const input = el("chat-input");
    if (input) input.focus();
  });

  log.appendChild(card);
  log.scrollTop = 0;
}

// Removes the full (not yet started) brief; the pinned one stays.
function removeScenarioLesson() {
  const c = el("chat-log") && el("chat-log").querySelector(".scenario-lesson:not(.scenario-lesson--pinned)");
  if (c) c.remove();
}

// Once a role-play is under way, its brief stays at the top of the chat as a
// collapsible card, so the key phrases and the tip are there while speaking.
// `opening`: the scene is just starting, so the brief shows expanded; otherwise
// it's only pinned when there is a conversation to sit above, and starts folded.
function ensurePinnedBrief(opening = false) {
  if (!session || !session.profile.features.scenarios || writingMode || !currentScenarioId) return;
  const log = el("chat-log");
  if (!log || log.querySelector(".scenario-lesson")) return; // a brief is already shown
  const visibleTurns = (session.state.conversation.recentTurns || []).filter((turn) => !turn.hidden).length;
  if (!opening && visibleTurns === 0) return;
  const lesson = getScenarioLesson(currentScenarioId);
  if (!lesson) return;
  const scenario = SCENARIOS.find((s) => s.id === currentScenarioId);
  const box = document.createElement("details");
  box.className = "scenario-lesson scenario-lesson--pinned";
  if (opening) box.open = true;
  box.innerHTML =
    `<summary class="scenario-lesson-head">${iconSvg("graduation-cap")}<h3 class="scenario-lesson-title"></h3>` +
    `<span class="scenario-lesson-toggle">Brief ${iconSvg("chevron-down")}</span></summary>` +
    `<p class="scenario-lesson-goal"></p>` +
    `<div class="scenario-lesson-block"><h4>${iconSvg("message-circle")} Key phrases</h4><ul class="scenario-lesson-phrases">${scenarioPhrasesHtml(lesson)}</ul></div>` +
    `<div class="scenario-lesson-block scenario-lesson-tip"><h4>${iconSvg("target")} Tip</h4><p class="scenario-lesson-tip-text"></p></div>`;
  box.querySelector(".scenario-lesson-title").textContent = scenario ? scenario.label : "";
  box.querySelector(".scenario-lesson-goal").textContent = lesson.goal || "";
  box.querySelector(".scenario-lesson-tip-text").textContent = lesson.tip || "";
  wireScenarioPhrases(box, lesson);
  log.prepend(box);
}

function initVoiceUi() {
  const micBtn = el("mic-btn");
  const ttsBtn = el("tts-mute-btn");

  if (isSpeechRecognitionSupported()) {
    micBtn.hidden = false;
    initVoiceInput({
      onInterim: (text) => {
        el("chat-input").value = text;
      },
      onFinal: (text) => {
        el("chat-input").value = text;
      },
      onEnd: () => {
        micBtn.classList.remove("mic-recording");
      },
    });
    micBtn.addEventListener("click", () => {
      if (micBtn.classList.contains("mic-recording")) {
        stopListening();
      } else {
        micBtn.classList.add("mic-recording");
        startListening();
      }
    });
  } else {
    micBtn.hidden = true;
  }

  const genderSelect = el("voice-gender-select");

  if (isSpeechSynthesisSupported()) {
    ttsBtn.hidden = false;
    updateTtsButtonLabel();
    ttsBtn.addEventListener("click", () => {
      setTtsMuted(!isTtsMuted());
      updateTtsButtonLabel();
    });

    genderSelect.hidden = false;
    genderSelect.value = getVoiceGenderPreference();
    genderSelect.addEventListener("change", () => {
      setVoiceGenderPreference(genderSelect.value);
      updateVoiceChoiceUi();
    });
    // The same choice in the adult Tools menu; both controls stay in step.
    document.querySelectorAll(".tools-voice-btn").forEach((b) =>
      b.addEventListener("click", () => {
        setVoiceGenderPreference(b.dataset.gender);
        updateVoiceChoiceUi();
        speak(b.dataset.gender === "male" ? "This is the male voice." : "This is the female voice.", {
          voice: learnerVoiceKey(session.profile),
        });
      })
    );
    updateVoiceChoiceUi();
  } else {
    ttsBtn.hidden = true;
    genderSelect.hidden = true;
  }
}

function updateVoiceChoiceUi() {
  const g = getVoiceGenderPreference();
  const sel = el("voice-gender-select");
  if (sel) sel.value = g;
  document.querySelectorAll(".tools-voice-btn").forEach((b) => {
    const on = b.dataset.gender === g;
    b.classList.toggle("tools-voice-btn--active", on);
    b.setAttribute("aria-pressed", String(on));
  });
}

function updateTtsButtonLabel() {
  const muted = isTtsMuted();
  el("tts-mute-btn").innerHTML = muted ? `${iconSvg("volume-x")} ${t("settings.voiceOff")}` : `${iconSvg("volume-2")} ${t("settings.voiceOn")}`;
  el("tts-mute-btn").setAttribute("aria-pressed", String(muted));
}

function updateMascotSelectUi() {
  const preference = chatMascotPreference();
  for (const pref of CHAT_CAST) {
    el(`mascot-select-${pref.toLowerCase()}`).classList.toggle("mascot-select-btn--active", pref === preference);
  }
}

// Re-renders the whole log from stored history so a mascot-preference change
// applies immediately to past turns too, not just future replies.
function rerenderChatLog() {
  el("chat-log").innerHTML = "";
  for (const turn of session.state.conversation.recentTurns) {
    if (turn.hidden) continue; // the role-play opener cue is never shown
    appendMessageToLog(turn.role, turn.text, session.profile);
  }
  ensurePinnedBrief();
}

// Learner turns only: the hidden opener cue is a user message but not the learner's.
function learnerTurnCount() {
  const turns = (session && session.state.conversation && session.state.conversation.recentTurns) || [];
  return turns.filter((turn) => turn.role === "user" && !turn.hidden).length;
}

function appendMessageToLog(role, text, profile) {
  const log = el("chat-log");
  const bubble = document.createElement("div");
  bubble.className = `chat-bubble chat-bubble--${role}`;

  if (role === "assistant" && profile && profile.features.mascots) {
    bubble.appendChild(renderMascotLines(text));
  } else {
    bubble.textContent = text;
  }

  log.appendChild(bubble);
  log.scrollTop = log.scrollHeight;
  return bubble;
}

function renderMascotLines(text) {
  const wrap = document.createElement("div");
  const parsed = parseMascotLines(text);
  const visible = visibleMascotLines(parsed);

  for (const { name, line } of visible) {
    const avatar = MASCOT_AVATARS[name];
    const row = document.createElement("div");
    row.className = "mascot-line";

    const img = document.createElement("img");
    img.src = avatar.img;
    img.alt = name;
    img.className = "mascot-avatar";
    img.onerror = function () {
      // Real PNG missing/broken — fall back to a big emoji, never a
      // broken-image icon.
      const fallback = document.createElement("span");
      fallback.className = "mascot-avatar mascot-avatar--emoji-fallback";
      fallback.textContent = avatar.emoji;
      this.replaceWith(fallback);
    };

    const bubble = document.createElement("div");
    bubble.className = "mascot-text";
    const nameSpan = document.createElement("span");
    nameSpan.className = "mascot-name";
    nameSpan.textContent = `${name}:`;
    bubble.appendChild(nameSpan);
    bubble.appendChild(document.createTextNode(` ${line}`));

    row.appendChild(img);
    row.appendChild(bubble);
    wrap.appendChild(row);
  }

  if (parsed.length === 0) {
    wrap.textContent = text; // graceful fallback if the format wasn't followed
  }
  return wrap;
}

// TTS segments for a mascot reply — only the selected mascot's line(s),
// without the "Name:" prefix, each line spoken in that mascot's own voice
// (Bobo squeaky-fast, Fizz lower-calmer) so the two are audibly different.
function buildSpokenSegments(text) {
  const parsed = parseMascotLines(text);
  if (parsed.length === 0) return [{ text, ...KIDS_VOICE_OPTIONS }];
  return visibleMascotLines(parsed).map((p) => ({ text: p.line, ...MASCOT_VOICES[p.name] }));
}

function appendSystemNotice(text) {
  const log = el("chat-log");
  const notice = document.createElement("div");
  notice.className = "chat-notice";
  notice.textContent = text;
  log.appendChild(notice);
  log.scrollTop = log.scrollHeight;
}

// Friendly empty-state for the adult (Business) chat, so a fresh session isn't a
// cold blank box. Explains what the member can do and offers quick-start
// scenario chips. Shown only when the conversation is empty; removed on the
// first message (see removeChatWelcome).
function renderChatWelcome() {
  const log = el("chat-log");
  if (!log) return;
  const name = (session.displayName || "").split(" ")[0];
  const card = document.createElement("div");
  card.className = "chat-welcome";
  const way = (icon, title, rest) =>
    `<li>${iconSvg(icon)}<span><b>${title}</b> — ${rest}</span></li>`;
  card.innerHTML =
    `<div class="chat-welcome-head">${iconSvg("graduation-cap")}<h3 class="chat-welcome-title"></h3></div>` +
    `<p class="chat-welcome-sub">Rehearse real work situations, sharpen your writing, and get coached — all in English.</p>` +
    `<ul class="chat-welcome-ways">` +
    way("message-circle", "Role-play", "a real scenario — pick one below and dive in") +
    way("pencil", "Writing", "switch to Writing mode to polish an email or message") +
    way("clipboard-list", "Debrief", "get a coaching scorecard after a role-play") +
    way("folder", "Phrases &amp; Documents", "ready-to-use lines and your own notes, in Tools") +
    `</ul>` +
    `<p class="chat-welcome-hint">Jump into a scenario:</p>` +
    `<div class="chat-welcome-chips"></div>`;
  // Set the member's name as TEXT, never HTML, so a name with special
  // characters can't inject markup (graphify finding).
  card.querySelector(".chat-welcome-title").textContent =
    (((session.state.progress && session.state.progress.totalTurns) || 0) > 0
      ? name ? `Welcome back, ${name}. ` : "Welcome back. "
      : name ? `Welcome, ${name}. ` : "Welcome. ") + "Let's practise Business English.";
  const chipsWrap = card.querySelector(".chat-welcome-chips");
  for (const id of ["status-meeting", "salary-negotiation", "give-feedback", "networking-smalltalk", "pitch-leadership"]) {
    const sc = SCENARIOS.find((s) => s.id === id);
    if (!sc) continue;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chat-welcome-chip";
    chip.textContent = sc.label;
    chip.addEventListener("click", () => {
      const sel = el("scenario-select");
      if (sel) sel.value = id;
      handleScenarioChange(id);
    });
    chipsWrap.appendChild(chip);
  }
  log.appendChild(card);
}

function removeChatWelcome() {
  const w = el("chat-log") && el("chat-log").querySelector(".chat-welcome");
  if (w) w.remove();
}

// Show the welcome only for the adult chat, with an empty conversation and not
// in writing mode.
function maybeShowChatWelcome() {
  if (!session || !session.profile.features.scenarios || writingMode) return;
  if (adultView !== "chat" || currentScenarioId) return; // the home screen is the welcome now
  const log = el("chat-log");
  if (!log || log.querySelector(".free-conversation-hint")) return;
  const turns = ((session.state.conversation && session.state.conversation.recentTurns) || []).filter((t) => !t.hidden);
  if (turns.length > 0) return;
  const p = document.createElement("div");
  p.className = "chat-notice free-conversation-hint";
  p.textContent = "Free conversation — talk about anything: work, plans, your week. Type or use the mic to start; I'll correct lightly as we go.";
  log.appendChild(p);
}

function renderBudgetIndicator() {
  // Null-safe like every other usageSnapshot reader: a state file created before
  // this field existed has no usageSnapshot, and there is no migration that adds
  // it — without the guard this throws during initChat and breaks the whole chat.
  const { estimatedCostUsd = 0, budgetUsd = 10 } = session.state.usageSnapshot || {};
  el("budget-indicator").textContent = `Usage this month: $${estimatedCostUsd.toFixed(2)} / $${budgetUsd.toFixed(2)}`;

  // The adult dashboard's usage card (same numbers, richer presentation). The
  // card is CSS-hidden for kids, so populating it is harmless there.
  const card = el("usage-card");
  if (card) {
    const pct = budgetUsd > 0 ? Math.min(100, Math.round((estimatedCostUsd / budgetUsd) * 100)) : 0;
    el("usage-spent").textContent = `$${estimatedCostUsd.toFixed(2)}`;
    el("usage-limit").textContent = `/ $${budgetUsd.toFixed(2)}`;
    el("usage-pct").textContent = `${pct}%`;
    el("usage-fill").style.width = `${pct}%`;
    el("usage-ring").style.setProperty("--pct", pct);
  }
}

function renderGamificationBar() {
  const g = session.state.gamification;
  el("gamification-points").innerHTML = `${iconSvg("star")} ${g.points}`;
  // Cumulative days practised (never resets) — gentle, not a breakable streak.
  el("gamification-streak").innerHTML = `${iconSvg("flame")} ${g.totalActiveDays || 0}`;
}

function renderBadgesPanel() {
  const panel = el("gamification-badges-panel");
  panel.innerHTML = "";
  const unlocked = new Set(session.state.gamification.badges);
  for (const badge of BADGES) {
    const chip = document.createElement("span");
    chip.className = `gamification-badge-chip${unlocked.has(badge.id) ? "" : " gamification-badge-chip--locked"}`;
    chip.textContent = `${badge.emoji} ${badgeLabel(badge.id)}`;
    panel.appendChild(chip);
  }
}

// Phrasebank — a coaching resource. Built once: a short intro, then each
// situation group is a collapsible section of rich cards (context + register +
// Hear / Copy / Use-in-chat). Content is static; only the actions are live.
function renderPhrasebank() {
  const panel = el("phrasebank-panel");
  panel.innerHTML = "";

  const intro = document.createElement("p");
  intro.className = "phrasebank-intro";
  intro.innerHTML =
    `${iconSvg("message-circle")} Ready-to-use lines for real work moments. ` +
    `Tap <b>Use</b> to drop one into the chat and practise it, <b>Hear</b> for pronunciation.`;
  panel.appendChild(intro);

  PHRASEBANK.forEach((group, gi) => {
    const section = document.createElement("div");
    section.className = "phrasebank-group" + (gi === 0 ? " phrasebank-group--open" : "");

    const head = document.createElement("button");
    head.type = "button";
    head.className = "phrasebank-group-head";
    head.innerHTML =
      `<span class="phrasebank-group-name">${group.icon ? `<span class="phrasebank-group-emoji">${group.icon}</span>` : ""}${group.category}</span> ${iconSvg("chevron-down")}`;

    const list = document.createElement("div");
    list.className = "phrasebank-list";
    list.hidden = gi !== 0;

    head.addEventListener("click", () => {
      list.hidden = !list.hidden;
      section.classList.toggle("phrasebank-group--open", !list.hidden);
    });

    for (const phrase of group.phrases) {
      list.appendChild(renderPhraseCard(phrase));
    }

    section.appendChild(head);
    section.appendChild(list);
    panel.appendChild(section);
  });
}

// One phrase card: the "when to use" context, the phrase, a register pill, and
// the three actions. Hear speaks it (TTS); Copy copies it; Use drops it into
// the chat input (closing the panel on mobile) so the member can practise it.
function renderPhraseCard(phrase) {
  const card = document.createElement("div");
  card.className = "phrase-card";

  const ctx = document.createElement("p");
  ctx.className = "phrase-ctx";
  ctx.textContent = phrase.context;

  const text = document.createElement("p");
  text.className = "phrase-text";
  text.textContent = phrase.text;

  const foot = document.createElement("div");
  foot.className = "phrase-foot";

  const reg = document.createElement("span");
  reg.className = `phrase-reg phrase-reg--${phrase.register || "neutral"}`;
  reg.textContent = phrase.register || "neutral";

  const actions = document.createElement("div");
  actions.className = "phrase-actions";

  const hear = document.createElement("button");
  hear.type = "button";
  hear.className = "phrase-act";
  hear.innerHTML = `${iconSvg("volume-2")} Hear`;
  hear.addEventListener("click", () => speak(phrase.text));

  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "phrase-act";
  copy.innerHTML = `${iconSvg("clipboard-list")} Copy`;
  copy.addEventListener("click", () => copyPhrase(phrase.text, copy));

  const use = document.createElement("button");
  use.type = "button";
  use.className = "phrase-act phrase-act--primary";
  use.innerHTML = `${iconSvg("send")} Use`;
  use.addEventListener("click", () => usePhraseInChat(phrase.text));

  actions.append(hear, copy, use);
  foot.append(reg, actions);
  card.append(ctx, text, foot);
  return card;
}

// Drop a phrase into the chat input so the member can tweak/send it. Closes the
// tool panel (important on mobile, where it's a full bottom-sheet) and focuses
// the input.
function usePhraseInChat(text) {
  if (activePanel) setActivePanel(activePanel); // close the open panel
  const input = el("chat-input");
  if (input) {
    input.value = text;
    input.focus();
    input.setSelectionRange(text.length, text.length);
  }
}

// CEFR is the Common European Framework self-rating (A1–C2). The app can't
// objectively assess a CEFR band, so it's an explicit SELF-assessment the member
// picks — labelled as such, never presented as a measured score.
const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

// "Progress" — a professional progress panel for the adult (Business) profile.
// Real counters only (nothing estimated), plus a self-declared CEFR level. No
// streak/minutes figures because the app doesn't track session time.
function renderProgressPro() {
  const panel = el("progress-pro-panel");
  const p = session.state.progress || {};
  const turns = p.totalTurns || 0;
  const practiced = new Set(p.scenariosPracticed || []);
  const scenariosTotal = SCENARIOS.length;
  const activeDays = p.activeDays || [];
  const snap = session.state.usageSnapshot || {};
  const spent = snap.estimatedCostUsd || 0;
  const budget = snap.budgetUsd || 10;
  const cefr = p.cefrLevel || "";
  const since = session.state.createdAt
    ? new Date(session.state.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })
    : "—";

  // Sessions this week = distinct active days within the last 7 calendar days.
  // activeDays entries are LOCAL YYYY-MM-DD keys (todayLocalDateString), so the
  // cutoff must be built from local date parts too — toISOString() is UTC and
  // was off by one day in UTC+2/+3 overnight, counting an extra "this week" day.
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 6);
  const weekKey = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, "0")}-${String(weekAgo.getDate()).padStart(2, "0")}`;
  const weekSessions = activeDays.filter((d) => d >= weekKey).length;

  const tile = (value, label) =>
    `<div class="progress-pro-tile"><span class="progress-pro-value">${value}</span><span class="progress-pro-label">${label}</span></div>`;

  // Competency snapshot — scenario coverage grouped by professional area, so it
  // reads as which competencies the member has actually practised.
  const byCategory = new Map();
  for (const s of SCENARIOS) {
    const c = byCategory.get(s.category) || { done: 0, total: 0 };
    c.total += 1;
    if (practiced.has(s.id)) c.done += 1;
    byCategory.set(s.category, c);
  }
  const competency = [...byCategory.entries()]
    .map(([cat, c]) => {
      const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
      return (
        `<li class="progress-pro-comp"><span class="progress-pro-comp-name">${cat}</span>` +
        `<span class="progress-pro-comp-count">${c.done}/${c.total}</span>` +
        `<span class="progress-pro-comp-bar"><i style="width:${pct}%"></i></span></li>`
      );
    })
    .join("");

  const cefrOptions = [`<option value="">—</option>`]
    .concat(CEFR_LEVELS.map((l) => `<option value="${l}"${l === cefr ? " selected" : ""}>${l}</option>`))
    .join("");

  // A gentle "what's worth doing next" plan — deliberately NOT a scored weekly
  // challenge. No streaks, no "you missed X", no reminders (matches the whole
  // app's no-pressure philosophy). Just a few concrete, actionable ideas that
  // broaden the member's range, rotating each week.
  const plan = buildWeeklyPlan(practiced);
  const scoresHtml = debriefScoresHtml();

  panel.innerHTML = `
    <div class="progress-pro-cefr">
      <label for="progress-cefr-select">Your level</label>
      <select id="progress-cefr-select">${cefrOptions}</select>
      <span class="progress-pro-cefr-note">CEFR · self-assessed</span>
    </div>
    <div class="progress-pro-grid">
      ${tile(turns, "Practice turns")}
      ${tile(`${practiced.size}/${scenariosTotal}`, "Scenarios practised")}
      ${tile(weekSessions, weekSessions === 1 ? "Session this week" : "Sessions this week")}
      ${
        isSuperAdmin(session.userEmail)
          ? tile(`$${spent.toFixed(2)}`, `used of $${budget.toFixed(0)} this month`)
          : tile(storedDebriefs().length, storedDebriefs().length === 1 ? "Debrief" : "Debriefs")
      }
    </div>
    <p class="progress-pro-since">Practising since ${since} · ${activeDays.length} ${activeDays.length === 1 ? "day" : "days"} total</p>
    ${scoresHtml}
    <div class="weekly-plan">
      <h4 class="progress-pro-head">This week</h4>
      <p class="weekly-plan-sub">A few ideas to keep momentum — no pressure, no streaks.</p>
      <ul class="weekly-plan-list">${plan.map(weeklyPlanItemHtml).join("")}</ul>
    </div>
    <h4 class="progress-pro-head">Competency snapshot</h4>
    <ul class="progress-pro-competency">${competency}</ul>`;

  // Persist the self-assessed CEFR level when the member sets it.
  const cefrSelect = el("progress-cefr-select");
  if (cefrSelect) {
    cefrSelect.addEventListener("change", () => {
      session.state.progress = session.state.progress || {};
      session.state.progress.cefrLevel = cefrSelect.value || null;
      saveState(session.accessToken, session.fileId, session.state);
    });
  }

  // Wire the plan's action buttons: each jumps straight to the thing it
  // suggests and closes the panel so the member lands on it.
  panel.querySelectorAll(".weekly-plan-action").forEach((btn) => {
    btn.addEventListener("click", () => {
      const kind = btn.dataset.kind;
      if (kind === "scenario") {
        const id = btn.dataset.scenario;
        closeActivePanel();
        enterScenario(id);
      } else if (kind === "writing") {
        closeActivePanel();
        openWriting();
      } else if (kind === "phrases") {
        setActivePanel("phrases"); // switches the open panel from progress to phrases
      }
    });
  });
}

// Coach scores over time, only from debriefs the member actually ran: the last
// score per skill, the average of the last five, and up to the last eight
// scores as small bars, plus the current focus.
function debriefScoresHtml() {
  const list = storedDebriefs();
  if (!list.length) {
    return `<h4 class="progress-pro-head">Coach scores</h4>
      <p class="debrief-scores-empty">No scores yet. After a role-play, tap Debrief — your scores appear here, and your coach builds on them next time.</p>`;
  }
  const lastEight = list.slice(-8);
  const rows = DEBRIEF_SKILLS.map((skill) => {
    const key = skill.toLowerCase();
    const vals = list.map((d) => (d.scores || {})[key]).filter((v) => typeof v === "number");
    if (!vals.length) return "";
    const last5 = vals.slice(-5);
    const avg = last5.reduce((a, b) => a + b, 0) / last5.length;
    const bars = lastEight
      .map((d) => (d.scores || {})[key])
      .filter((v) => typeof v === "number")
      .map((v) => `<i style="height:${v * 20}%" title="${v}/5"></i>`)
      .join("");
    return (
      `<li class="debrief-score"><span class="debrief-score-name">${skill}</span>` +
      `<span class="debrief-score-bars" aria-hidden="true">${bars}</span>` +
      `<span class="debrief-score-val">${vals[vals.length - 1]}/5</span>` +
      `<span class="debrief-score-avg">avg ${avg.toFixed(1)}</span></li>`
    );
  }).join("");
  const latest = list[list.length - 1];
  return `<h4 class="progress-pro-head">Coach scores</h4>
    <p class="debrief-scores-sub">${list.length} ${list.length === 1 ? "debrief" : "debriefs"} · latest ${escapeHtml(latest.date)} · average of your last five</p>
    <ul class="debrief-scores">${rows}</ul>
    ${latest.focus ? `<p class="debrief-focus"><strong>Working on:</strong> ${escapeHtml(latest.focus)}</p>` : ""}`;
}

// Close whatever adult tool panel is open (used by the weekly-plan buttons so
// the member lands on the chat / the thing they picked, not back in the panel).
function closeActivePanel() {
  if (activePanel) setActivePanel(activePanel);
}

// A stable-per-week index, so the plan's suggestions don't reshuffle every time
// the panel is opened, but do refresh each week.
function copyPhrase(text, rowEl) {
  const flash = () => {
    const prev = rowEl.innerHTML;
    rowEl.classList.add("phrase-act--copied");
    rowEl.textContent = "Copied ✓";
    setTimeout(() => {
      rowEl.innerHTML = prev;
      rowEl.classList.remove("phrase-act--copied");
    }, 900);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(flash).catch(() => fallbackCopy(text, flash));
  } else {
    fallbackCopy(text, flash);
  }
}

// execCommand fallback for insecure contexts / older WebViews where the async
// Clipboard API is unavailable or blocked.
function fallbackCopy(text, onDone) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    onDone();
  } catch { /* clipboard blocked; fail silently rather than disrupt the chat */ }
}

function showBanner(message) {
  const banner = el("budget-warning");
  banner.textContent = message;
  banner.hidden = false;
}

function hideBanner() {
  el("budget-warning").hidden = true;
}

export function todayLocalDateString() {
  const now = new Date();
  if (window.__debugForceYesterday) {
    now.setDate(now.getDate() - 1); // manual test hook — see plan verification step C.3
  }
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

// Mirrors every turn into a same-day accumulator that is NOT trimmed by
// MAX_STORED_TURNS, so a busy day's early turns survive long enough to reach
// the parent-progress sync — resets only when the calendar day changes.
// Exported: js/lessons.js also calls this to log lesson activity into the
// same daily-turns mechanism the parent dashboard reads.
export function recordTurnForParentSync(state, turn) {
  if (!state.parentSync) return;
  const today = todayLocalDateString();
  if (state.parentSync.todayDate !== today) {
    state.parentSync.todayDate = today;
    state.parentSync.todayTurns = [];
  }
  state.parentSync.todayTurns.push(turn);
}

// Toggle between role-play (the default conversation) and the stateless
// writing editor. Switching to writing clears the visible log for a clean
// editor surface; switching back re-renders the preserved role-play history.
function setWritingMode(on) {
  writingMode = on;
  el("chat-mode-roleplay").classList.toggle("chat-mode-btn--active", !on);
  el("chat-mode-writing").classList.toggle("chat-mode-btn--active", on);
  el("chat-mode-roleplay").setAttribute("aria-pressed", String(!on));
  el("chat-mode-writing").setAttribute("aria-pressed", String(on));

  // The scenario picker and Debrief are role-play concepts — hide them in
  // writing mode (and only ever for a scenario-capable profile). Panel
  // visibility stays owned by setActivePanel.
  const scenarioCapable = !!(session && session.profile.features.scenarios);
  elHidden("scenario-select-wrap", on || !scenarioCapable);
  elHidden("debrief-btn", on || !scenarioCapable);
  elHidden("tools-debrief", on); // Debrief reviews a role-play, not writing

  el("chat-input").placeholder = on
    ? "Paste an email, message or paragraph and I'll polish it…"
    : defaultChatPlaceholder;

  if (on) {
    el("chat-log").innerHTML = "";
    appendSystemNotice(
      "Paste an email, message or paragraph. You'll get a polished version you can copy, plus a few notes. Pick a tone below if you want it changed. Texts aren't saved."
    );
  } else if (session) {
    rerenderChatLog();
    maybeShowChatWelcome();
  }
}

async function handleSend() {
  const input = el("chat-input");
  const text = input.value.trim();
  if (!text) return;

  removeChatWelcome();
  if (el("chat-log") && el("chat-log").querySelector(".scenario-lesson:not(.scenario-lesson--pinned)")) {
    // The learner started typing instead of tapping "Start role-play".
    removeScenarioLesson();
    ensurePinnedBrief(true);
  }

  if (writingMode) {
    await handleWritingSend(text);
    return;
  }

  input.value = "";
  const bubble = appendMessageToLog("user", text);
  const userTurn = { role: "user", text, ts: new Date().toISOString() };
  await runChatTurn(userTurn, {
    onFail: (reason) => {
      // Nothing half-sent stays behind: the bubble goes, the text comes back.
      if (bubble) bubble.remove();
      if (!input.value.trim()) input.value = text;
      showBanner(`Your message wasn't sent${reason ? ` (${reason})` : ""}. It's back in the box — tap Send to try again.`);
    },
  });
}

// The practice partner opens the scene. Sent as a hidden user turn (see
// OPENER_CUE); if it fails the learner simply starts the scene themselves.
async function requestPartnerOpener() {
  if (!session || !currentScenarioId || learnerTurnCount() > 0) return;
  const cue = { role: "user", text: OPENER_CUE, ts: new Date().toISOString(), hidden: true };
  await runChatTurn(cue, {
    practice: false,
    onFail: () => appendSystemNotice("Type your first line to begin the scene."),
  });
}

// One round-trip of the role-play / free conversation. The turn is added to
// history only for the request; if no reply comes back it is taken out again,
// so a failed message is never re-sent twice later.
async function runChatTurn(turn, { practice = true, onFail } = {}) {
  el("chat-send").disabled = true;
  const turns = session.state.conversation.recentTurns;
  turns.push(turn);
  const dropTurn = () => {
    const i = turns.lastIndexOf(turn);
    if (i !== -1) turns.splice(i, 1);
  };

  const rollingWindow = turns.slice(-ROLLING_WINDOW_SIZE).map((t) => ({ role: t.role, content: t.text }));

  try {
    const documentEntry = (session.state.documentContext || {})[currentScenarioId];
    const result = await sendChatMessage({
      userEmail: session.userEmail,
      profileId: session.profile.id,
      messages: rollingWindow,
      conversationSummary: progressNotesForWorker(),
      scenarioId: currentScenarioId,
      documentContext: documentEntry ? documentEntry.text : null,
      lessonWordList: session.lessonWordList,
      mascotPreference: session.profile.features.mascots ? chatMascotPreference() : null,
    });

    if (result.budgetStatus === "soft_block") {
      dropTurn();
      if (session.profile.features.scenarios) {
        showBanner(ADULT_LIMIT_REACHED);
        if (practice && turn.text && !el("chat-input").value.trim()) el("chat-input").value = turn.text;
        // remove the learner's bubble: nothing was answered
        const bubbles = el("chat-log").querySelectorAll(".chat-bubble--user");
        if (practice && bubbles.length) bubbles[bubbles.length - 1].remove();
      } else {
        showBanner(result.message);
      }
      return;
    }

    if (!turn.hidden) recordTurnForParentSync(session.state, turn);
    appendMessageToLog("assistant", result.reply, session.profile);
    if (session.profile.features.mascots) {
      speakLines(buildSpokenSegments(result.reply));
    } else {
      speak(result.reply, { voice: learnerVoiceKey(session.profile) });
    }
    const assistantTurn = { role: "assistant", text: result.reply, ts: new Date().toISOString() };
    turns.push(assistantTurn);
    recordTurnForParentSync(session.state, assistantTurn);

    if (practice) {
      session.state.progress.totalTurns += 1;

      // Adult "Progress" metrics — real counters only (no fabricated numbers):
      // which scenarios have actually been practiced, and which calendar days
      // the member was active. Both tolerate older saved states without them.
      if (session.profile.features.scenarios) {
        const p = session.state.progress;
        p.scenariosPracticed = p.scenariosPracticed || [];
        if (currentScenarioId && !p.scenariosPracticed.includes(currentScenarioId)) {
          p.scenariosPracticed.push(currentScenarioId);
        }
        p.activeDays = p.activeDays || [];
        const today = todayLocalDateString();
        if (!p.activeDays.includes(today)) p.activeDays.push(today);
        // Keep the (always-visible on desktop) Progress panel in sync.
        renderProgressPro();
      }

      if (session.profile.features.gamification) {
        const newlyUnlocked = updateGamificationAfterTurn(session.state);
        renderGamificationBar();
        renderBadgesPanel();
        for (const badge of newlyUnlocked) {
          appendSystemNotice(t("chat.newBadge", { label: badgeLabel(badge.id) }));
        }
      }
    }

    applyUsageSnapshot(result);

    if (turns.length > MAX_STORED_TURNS) {
      session.state.conversation.recentTurns = turns.slice(-MAX_STORED_TURNS);
    }

    await saveState(session.accessToken, session.fileId, session.state);

    if (session.profile.features.parentVisible) {
      // Fire-and-forget: the parent dashboard is a bonus mirror, never a
      // dependency for the child's own chat experience — a sync failure must
      // never surface as an error to the child or block sending.
      syncProgress({
        userEmail: session.userEmail,
        profileId: session.profile.id,
        displayName: session.displayName,
        gamification: gamificationWithRewards(session.state, session.profile),
        progress: session.state.progress,
        date: session.state.parentSync.todayDate,
        turns: session.state.parentSync.todayTurns,
      }).catch((err) => console.warn("Parent-progress sync failed (non-fatal):", err));
    }
  } catch (err) {
    // Only a failure BEFORE the reply arrived drops the turn; a save failure
    // after it leaves the (already shown) reply in place.
    const answered = turns.length && turns[turns.length - 1].role === "assistant" && turns.includes(turn);
    if (!answered) {
      dropTurn();
      if (onFail) onFail(err && err.message);
      else showBanner(`Something went wrong: ${err.message}`);
    } else {
      showBanner(`Your progress couldn't be saved just now: ${err.message}`);
    }
  } finally {
    el("chat-send").disabled = false;
  }
}

// What the Worker hands the model as "User progress notes": the self-assessed
// level (so it pitches its English right) plus any saved notes.
function progressNotesForWorker() {
  const notes = [];
  const cefr = session.state.progress && session.state.progress.cefrLevel;
  if (cefr) {
    notes.push(
      `The learner rates their own English as CEFR ${cefr}. Pitch your vocabulary, sentence length and the depth of your corrections to that level.`
    );
  }
  const recent = storedDebriefs().slice(-3).reverse();
  if (recent.length) {
    notes.push("Recent coaching debriefs (newest first) — weave gentle practice of these focus points into the conversation when it fits naturally; never lecture:");
    for (const d of recent) {
      const label = d.scenarioId ? (SCENARIOS.find((x) => x.id === d.scenarioId) || {}).label || "Free conversation" : "Free conversation";
      const sc = d.scores || {};
      const fix = (d.phrasings || [])[0];
      notes.push(
        `- ${d.date}, ${label}: fluency ${sc.fluency}/5, professionalism ${sc.professionalism}/5, vocabulary ${sc.vocabulary}/5.` +
          (d.focus ? ` Focus: ${d.focus}` : "") +
          (fix ? ` (e.g. "${fix[0]}" -> "${fix[1]}")` : "")
      );
    }
  }
  if (session.state.conversation.summary) notes.push(session.state.conversation.summary);
  return notes.length ? notes.join("\n") : null;
}

// Writing mode: one stateless round-trip through the same Worker /chat. We send
// the draft wrapped in an editor instruction as a SINGLE message — no scenario,
// no rolling window, nothing persisted to recentTurns — so the editor can't be
// derailed by, or leak into, the learner's role-play history. The usage/budget
// snapshot is still updated (the call costs the same as any chat turn).
async function handleWritingSend(draft) {
  const input = el("chat-input");
  input.value = "";
  el("chat-send").disabled = true;

  appendMessageToLog("user", draft, session.profile);

  try {
    const result = await sendChatMessage({
      userEmail: session.userEmail,
      profileId: session.profile.id,
      messages: [{ role: "user", content: WRITING_EDITOR_PROMPT(draft, writingTone) }],
      conversationSummary: null,
      scenarioId: null,
      documentContext: null,
      lessonWordList: null,
      mascotPreference: session.profile.features.mascots ? chatMascotPreference() : null,
    });

    if (result.budgetStatus === "soft_block") {
      showBanner(session.profile.features.scenarios ? ADULT_LIMIT_REACHED : result.message);
      if (!input.value.trim()) input.value = draft;
      return;
    }

    const replyBubble = appendMessageToLog("assistant", result.reply, session.profile);
    addCopyPolishedButton(replyBubble, result.reply);
    applyUsageSnapshot(result);
  } catch (err) {
    if (!input.value.trim()) input.value = draft;
    showBanner(`Your text wasn't sent (${err.message}). It's back in the box — tap Send to try again.`);
  } finally {
    el("chat-send").disabled = false;
  }
}

// Shared usage/budget update for the stateless adult tools (writing, debrief):
// roll the month-to-date cost from the Worker into the snapshot, refresh the
// indicator, and surface the budget-warning banner.
function applyUsageSnapshot(result) {
  // Guarded: if the Worker omits costUsd, keep the previous estimate rather
  // than throwing after the reply is already on screen.
  const prevCost = (session.state.usageSnapshot && session.state.usageSnapshot.estimatedCostUsd) || 0;
  const freshCost =
    result.costUsd && typeof result.costUsd.monthToDateForUser === "number" ? result.costUsd.monthToDateForUser : prevCost;
  session.state.usageSnapshot = {
    ...session.state.usageSnapshot,
    monthKey: new Date().toISOString().slice(0, 7),
    estimatedCostUsd: freshCost,
    lastSyncedAt: new Date().toISOString(),
  };
  renderBudgetIndicator();
  if (result.budgetStatus === "warn") {
    showBanner(LIMIT_NEAR);
  } else {
    hideBanner();
  }
}

// Debrief scores kept in the member's own Drive state (progress.debriefs), so
// Progress can show how they move and the AI can build on the last focus.
const DEBRIEF_SKILLS = ["Fluency", "Professionalism", "Vocabulary"];
const MAX_STORED_DEBRIEFS = 40;

// Reads the coach's plain-text scorecard. Returns null unless all three scores
// are there — a half-read card is never stored as if it were complete.
function parseDebrief(reply) {
  const text = String(reply || "");
  const scores = {};
  for (const skill of DEBRIEF_SKILLS) {
    const m = text.match(new RegExp(`${skill}\\s*:\\s*([1-5])\\s*/\\s*5`, "i"));
    if (!m) return null;
    scores[skill.toLowerCase()] = Number(m[1]);
  }
  const section = (name) => {
    const m = text.match(new RegExp(`${name}\\s*\\n([\\s\\S]*?)(?:\\n\\s*\\n[A-Z][A-Z ]+\\n|$)`));
    return m ? m[1] : "";
  };
  const bullets = (block) =>
    block
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => /^[-•]/.test(l))
      .map((l) => l.replace(/^[-•]\s*/, "").trim())
      .filter(Boolean);
  const focus = bullets(section("ONE THING TO WORK ON"))[0] || "";
  const phrasings = bullets(section("BETTER PHRASINGS"))
    .map((l) => l.split(/\s*(?:->|→)\s*/))
    .filter((pair) => pair.length === 2 && pair[0] && pair[1])
    .slice(0, 3);
  return { scores, focus: focus.slice(0, 200), phrasings };
}

function storedDebriefs() {
  const p = session.state.progress || {};
  return Array.isArray(p.debriefs) ? p.debriefs : [];
}

// Debrief the current role-play: send the transcript to the coach in one
// stateless request and show the review. The scorecard is saved to Progress.
async function handleDebrief() {
  // Only what was said since the last debrief, so the same lines are never
  // scored twice and an old conversation doesn't colour today's card.
  const since = (session.state.progress && session.state.progress.lastDebriefAt) || "";
  const turns = (session.state.conversation.recentTurns || []).filter(
    (turn) => !turn.hidden && (turn.role === "user" || turn.role === "assistant") && (!since || (turn.ts || "") > since)
  );
  const learnerTurns = turns.filter((turn) => turn.role === "user");
  if (learnerTurns.length < 2) {
    appendSystemNotice(
      since && (session.state.conversation.recentTurns || []).some((turn) => turn.role === "user" && !turn.hidden)
        ? "This conversation is already reviewed. Keep going — a few more of your own messages — then tap Debrief again."
        : "Have a short conversation first — a few of your own messages — then tap Debrief and I'll review your English."
    );
    return;
  }

  // Guard re-entry: Debrief can be launched from the header button OR the mobile
  // Tools menu, so a disabled header button alone doesn't stop a double-tap.
  if (debriefInFlight) return;
  debriefInFlight = true;

  const transcript = turns
    .map((turn) => `${turn.role === "user" ? "You" : "Partner"}: ${turn.text}`)
    .join("\n");

  el("debrief-btn").disabled = true;
  el("chat-send").disabled = true;
  appendSystemNotice("Reviewing your conversation…");

  try {
    const result = await sendChatMessage({
      userEmail: session.userEmail,
      profileId: session.profile.id,
      messages: [{ role: "user", content: DEBRIEF_PROMPT(transcript, (storedDebriefs().slice(-1)[0] || {}).focus || "") }],
      conversationSummary: null,
      scenarioId: null,
      documentContext: null,
      lessonWordList: null,
      mascotPreference: session.profile.features.mascots ? chatMascotPreference() : null,
    });

    if (result.budgetStatus === "soft_block") {
      showBanner(session.profile.features.scenarios ? ADULT_LIMIT_REACHED : result.message);
      return;
    }

    appendMessageToLog("assistant", result.reply, session.profile);
    applyUsageSnapshot(result);

    const parsed = parseDebrief(result.reply);
    const p = (session.state.progress = session.state.progress || {});
    p.lastDebriefAt = turns[turns.length - 1].ts || new Date().toISOString();
    if (parsed) {
      p.debriefs = storedDebriefs()
        .concat([{ date: todayLocalDateString(), scenarioId: currentScenarioId || null, ...parsed }])
        .slice(-MAX_STORED_DEBRIEFS);
      appendSystemNotice("Scores saved to Progress. Your coach will build on this next time.");
      renderProgressPro();
    }
    await saveState(session.accessToken, session.fileId, session.state);
  } catch (err) {
    showBanner(`The review couldn't be loaded (${err.message}). Tap Debrief to try again.`);
  } finally {
    debriefInFlight = false;
    el("debrief-btn").disabled = false;
    el("chat-send").disabled = false;
  }
}
