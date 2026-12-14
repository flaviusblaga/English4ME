import { fetchChildProgress, fetchFamilyRewards, saveFamilyRewards, adminResetLessons, adminGetSchool, adminSetSchool } from "./worker-client.js";
import { GRADE_LABELS, gradeHasContent } from "./school.js";
import { BADGES, badgeLabel } from "./gamification.js";
import { setActiveRewards } from "./rewards.js";
import { iconSvg } from "./icons.js";
import { t, moduleName } from "./i18n.js";
import { getCategories, ensureGrammarExtras, GRAMMAR_TIERS } from "./lesson-structure.js";
import { getProfile } from "./profile.js";

const LAST_CHILD_EMAIL_KEY = "engleza-familie:lastChildEmail";

function el(id) {
  return document.getElementById(id);
}

export function initParentView() {
  el("parent-view-load-btn").addEventListener("click", handleLoad);
  el("reward-settings-save").addEventListener("click", handleSaveRewards);
  fillRewardForm();

  initSchoolSettings();

  const resetModule = el("reset-module-select");
  if (resetModule) resetModule.addEventListener("change", renderResetPicker);
  renderResetPicker();
}

// Fills the child dropdown from the signed-in adult's own family. Called by
// app.js every time the parent view opens, so it works for any family in the
// registry — no more typing an email by hand. `children` is [{ name, email }].
export function setParentChildren(children) {
  const select = el("parent-view-child-select");
  if (!select) return;
  select.innerHTML = "";

  if (!children.length) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = t("parent.noChild");
    select.appendChild(opt);
    return;
  }

  for (const child of children) {
    const opt = document.createElement("option");
    opt.value = child.email;
    opt.textContent = child.name;
    select.appendChild(opt);
  }

  // Re-select whoever was viewed last, if they're still in the list.
  const last = localStorage.getItem(LAST_CHILD_EMAIL_KEY);
  if (last && children.some((c) => c.email === last)) select.value = last;

  // The reset and school panels use their own copies of the same child list.
  copyChildOptions(select, el("school-child-select"));
  const resetSelect = el("reset-child-select");
  if (resetSelect) {
    resetSelect.innerHTML = "";
    if (!children.length) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = t("parent.noChild");
      resetSelect.appendChild(opt);
    } else {
      for (const child of children) {
        const opt = document.createElement("option");
        opt.value = child.email;
        opt.textContent = child.name;
        resetSelect.appendChild(opt);
      }
      if (last && children.some((c) => c.email === last)) resetSelect.value = last;
    }
  }
}

// The Control Panel's cross-family view (super-admin only): the child dropdowns
// list EVERY family's children, grouped by family name (an <optgroup> each).
// `families` is the merged static + KV list built in app.js. The Worker
// authorises the super-admin to read/reset any of them.
export function setAllFamiliesChildren(families) {
  const last = localStorage.getItem(LAST_CHILD_EMAIL_KEY);

  const build = (select) => {
    if (!select) return;
    select.innerHTML = "";
    let any = false;
    for (const fam of families || []) {
      const kids = (fam.members || [])
        .filter((m) => m.kind === "kid")
        .map((m) => ({ name: m.name, email: (m.emails || [])[0] }))
        .filter((c) => c.email);
      if (!kids.length) continue;
      any = true;
      const group = document.createElement("optgroup");
      group.label = fam.name || "Familie";
      for (const kid of kids) {
        const opt = document.createElement("option");
        opt.value = kid.email;
        opt.textContent = kid.name;
        group.appendChild(opt);
      }
      select.appendChild(group);
    }
    if (!any) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = t("parent.noChild");
      select.appendChild(opt);
    }
    if (last && [...select.options].some((o) => o.value === last)) select.value = last;
  };

  build(el("parent-view-child-select"));
  build(el("reset-child-select"));
  build(el("school-child-select"));
  loadSchoolForChild();
}

function copyChildOptions(from, to) {
  if (!from || !to) return;
  to.innerHTML = from.innerHTML;
  to.value = from.value;
  loadSchoolForChild();
}

// ---- School year: grade + start date per child ----
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function initSchoolSettings() {
  const gradeSel = el("school-grade-select");
  if (!gradeSel) return;
  gradeSel.innerHTML = "";
  // Only grades the app already has content for can be chosen.
  for (const [grade, label] of Object.entries(GRADE_LABELS)) {
    if (!gradeHasContent(grade)) continue;
    const opt = document.createElement("option");
    opt.value = grade;
    opt.textContent = label;
    gradeSel.appendChild(opt);
  }
  el("school-start-input").value = todayIso();
  el("school-child-select").addEventListener("change", loadSchoolForChild);
  el("school-save-btn").addEventListener("click", () => saveSchool(false));
  el("school-clear-btn").addEventListener("click", () => saveSchool(true));
}

function schoolStatus(text) {
  const status = el("school-status");
  status.textContent = text;
  status.hidden = !text;
}

async function loadSchoolForChild() {
  const childSel = el("school-child-select");
  if (!childSel || !childSel.value) return;
  schoolStatus("");
  const panel = el("school-settings");
  try {
    const { school } = await adminGetSchool(childSel.value);
    panel.hidden = false;
    if (school) {
      if ([...el("school-grade-select").options].some((o) => o.value === school.grade)) {
        el("school-grade-select").value = school.grade;
      }
      el("school-start-input").value = school.startDate;
      schoolStatus(`Set: ${GRADE_LABELS[school.grade] || school.grade}, from ${school.startDate}.`);
    } else {
      el("school-start-input").value = todayIso();
      schoolStatus("Not set: this child uses the level modules.");
    }
  } catch (err) {
    // A server without the school-year routes answers 404: keep the panel
    // hidden until the Worker is updated, instead of showing a broken form.
    if (err.status === 404) panel.hidden = true;
  }
}

async function saveSchool(clear) {
  const childSel = el("school-child-select");
  const childEmail = childSel ? childSel.value : "";
  if (!childEmail) return schoolStatus("Select a child.");
  const grade = clear ? null : el("school-grade-select").value;
  const startDate = el("school-start-input").value;
  if (!clear && (!grade || !startDate)) return schoolStatus("Choose a grade and a start date.");
  schoolStatus("Saving…");
  try {
    await adminSetSchool({ childEmail, grade, startDate });
    schoolStatus(
      clear
        ? "School year turned off. The child sees the level modules again."
        : `Saved. ${GRADE_LABELS[grade]} starts on ${startDate}; it applies next time the child opens the app.`
    );
  } catch (err) {
    schoolStatus(err.code === "forbidden" ? "Only a parent in the family can change this." : `Couldn't save: ${err.message}`);
  }
}

// ---- Admin: reset a child's lessons ----
// Builds the tier → category → lesson picker (static structure) with a reset
// button at each level. The reset is queued on the Worker and applied on the
// child's device when they next open that module (see applyPendingResets).
async function renderResetPicker() {
  const body = el("reset-lessons-body");
  if (!body) return;
  const profileId = el("reset-module-select").value;
  let contentTier = null;
  try {
    contentTier = getProfile(profileId).contentTier;
  } catch {
    /* unknown profile — leave empty */
  }
  body.innerHTML = "";
  if (!contentTier) return;
  // The Advanced/Expert/Teen structure lives in the lazy-loaded grammar banks,
  // so load them before reading the picker's categories for those tiers.
  if (GRAMMAR_TIERS.has(contentTier)) await ensureGrammarExtras();

  const allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = "btn btn-small reset-all-btn";
  allBtn.innerHTML = `${iconSvg("rotate-cw")} Reset the whole module`;
  allBtn.addEventListener("click", () => doReset({ all: true, label: "tot modulul" }));
  body.appendChild(allBtn);

  for (const cat of getCategories(contentTier)) {
    const wrap = document.createElement("div");
    wrap.className = "reset-cat";

    const head = document.createElement("div");
    head.className = "reset-cat-head";
    const title = document.createElement("strong");
    title.textContent = `${cat.emoji} ${cat.label}`;
    const catBtn = document.createElement("button");
    catBtn.type = "button";
    catBtn.className = "btn btn-small";
    catBtn.textContent = "Reset the category";
    catBtn.addEventListener("click", () =>
      doReset({ lessonIds: cat.lessons.map((l) => l.id), label: cat.label })
    );
    head.append(title, catBtn);
    wrap.appendChild(head);

    for (const lesson of cat.lessons) {
      const row = document.createElement("div");
      row.className = "reset-lesson-row";
      const name = document.createElement("span");
      name.textContent = `${lesson.emoji || ""} ${lesson.label}`;
      const lBtn = document.createElement("button");
      lBtn.type = "button";
      lBtn.className = "btn btn-small btn-icon";
      lBtn.innerHTML = iconSvg("rotate-cw");
      lBtn.title = `Reset "${lesson.label}"`;
      lBtn.setAttribute("aria-label", `Reset ${lesson.label}`);
      lBtn.addEventListener("click", () => doReset({ lessonIds: [lesson.id], label: lesson.label }));
      row.append(name, lBtn);
      wrap.appendChild(row);
    }
    body.appendChild(wrap);
  }
}

async function doReset({ all, lessonIds, label }) {
  const childSelect = el("reset-child-select");
  const status = el("reset-lessons-status");
  const childEmail = childSelect ? childSelect.value : "";
  const childName = childSelect && childSelect.selectedOptions[0] ? childSelect.selectedOptions[0].textContent : "";
  if (!childEmail) {
    status.textContent = "Select a child.";
    status.hidden = false;
    return;
  }
  const profileId = el("reset-module-select").value;
  if (!window.confirm(`Reset "${label}" for ${childName}? The lessons become undone (points stay).`)) return;

  status.hidden = false;
  status.textContent = "Se trimite…";
  try {
    await adminResetLessons({ childEmail, profileId, all: !!all, lessonIds: lessonIds || [] });
    status.innerHTML = iconSvg("circle-check");
    status.append(` Reset sent for "${label}". It applies on the child's device when they open the module.`);
  } catch (err) {
    status.textContent =
      err.code === "forbidden"
        ? "Only a parent in the family can reset."
        : `Nu s-a putut reseta: ${err.message}`;
  }
}

const BONUS_TIERS = ["beginner", "intermediate", "advanced", "expert"];

// Shows what is currently in force. Failing quietly is right here: a parent
// opening this panel while the Worker is unreachable should see the defaults,
// not an error blocking the rest of the screen.
async function fillRewardForm() {
  let scheme;
  try {
    scheme = (await fetchFamilyRewards()).rewards;
  } catch {
    return;
  }
  el("reward-per-lesson-amount").value = scheme.perLesson.amount;
  el("reward-per-lesson-unit").value = scheme.perLesson.unit;
  el("reward-bonus-unit").value = scheme.moduleBonus.unit;
  for (const tier of BONUS_TIERS) {
    el(`reward-bonus-${tier}`).value = scheme.moduleBonus[tier];
  }
}

async function handleSaveRewards() {
  const status = el("reward-settings-status");
  const button = el("reward-settings-save");

  const payload = {
    perLesson: {
      amount: el("reward-per-lesson-amount").value,
      unit: el("reward-per-lesson-unit").value,
    },
    moduleBonus: { unit: el("reward-bonus-unit").value },
  };
  for (const tier of BONUS_TIERS) {
    payload.moduleBonus[tier] = el(`reward-bonus-${tier}`).value;
  }

  button.disabled = true;
  status.hidden = false;
  status.textContent = t("admin.saving");

  try {
    const result = await saveFamilyRewards(payload);
    // Apply to this session too, so the parent sees the new wording without
    // signing out and back in.
    setActiveRewards(result.rewards);
    status.innerHTML = iconSvg("circle-check");
    status.append(t("parent.saved"));
  } catch (err) {
    status.textContent =
      err.code === "forbidden"
        ? t("parent.saveForbidden")
        : t("parent.saveErr", { msg: err.message });
  } finally {
    button.disabled = false;
  }
}

async function handleLoad() {
  const email = el("parent-view-child-select").value;
  const profileId = el("parent-view-profile-select").value;
  const status = el("parent-view-status");
  const results = el("parent-view-results");

  if (!email) {
    status.textContent = t("parent.selectChild");
    status.hidden = false;
    results.hidden = true;
    return;
  }

  localStorage.setItem(LAST_CHILD_EMAIL_KEY, email);
  status.textContent = t("parent.loading");
  status.hidden = false;
  results.hidden = true;

  try {
    const record = await fetchChildProgress({ userEmail: email, profileId });
    renderRecord(record);
    status.hidden = true;
    results.hidden = false;
  } catch (err) {
    results.hidden = true;
    if (err.code === "not_found") {
      status.textContent = t("parent.notFound");
    } else {
      status.textContent = t("parent.loadErr", { msg: err.message });
    }
    status.hidden = false;
  }
}

function renderRecord(record) {
  const nameEl = el("parent-view-name");
  nameEl.innerHTML = iconSvg("eye");
  nameEl.append(t("parent.progressTitle", { name: record.displayName || record.userEmail }));
  el("parent-view-points").textContent = record.gamification ? record.gamification.points : 0;
  // Gentle cumulative days practised (never resets), matching the child's own
  // view — not a breakable "days in a row" streak.
  el("parent-view-streak").textContent = record.gamification ? (record.gamification.totalActiveDays || 0) : 0;
  el("parent-view-turns").textContent = record.progress ? record.progress.totalTurns : 0;

  renderRewards(record.gamification && record.gamification.rewards);

  const badgesPanel = el("parent-view-badges");
  badgesPanel.innerHTML = "";
  const unlocked = new Set(record.gamification ? record.gamification.badges : []);
  for (const badge of BADGES) {
    const chip = document.createElement("span");
    chip.className = `gamification-badge-chip${unlocked.has(badge.id) ? "" : " gamification-badge-chip--locked"}`;
    chip.textContent = `${badge.emoji} ${badgeLabel(badge.id)}`;
    badgesPanel.appendChild(chip);
  }

  const capsNote = el("parent-view-caps-note");
  if (record.droppedDays > 0) {
    capsNote.textContent = t("parent.capsNote", { n: record.dailyLogs.length, d: record.droppedDays });
    capsNote.hidden = false;
  } else {
    capsNote.hidden = true;
  }

  const daysWrap = el("parent-view-days");
  daysWrap.innerHTML = "";
  const sortedDays = [...record.dailyLogs].sort((a, b) => (a.date < b.date ? 1 : -1)); // newest first
  for (const day of sortedDays) {
    daysWrap.appendChild(renderDay(day));
  }
}

// The child's real-world reward status (agreed ladder: screen time per
// completed lesson + a per-level money bonus for finishing the module) —
// synced from the child's device inside the gamification payload, so this
// shows without any Worker change. Older synced records predate the field
// and simply hide the card.
function renderRewards(rewards) {
  const card = el("parent-view-rewards");
  if (!rewards) {
    card.hidden = true;
    return;
  }

  card.innerHTML = "";

  const heading = document.createElement("p");
  heading.className = "rewards-card-heading";
  heading.innerHTML = iconSvg("trophy");
  heading.append(t("parent.rewardsHeading"));
  card.appendChild(heading);

  const progressLine = document.createElement("p");
  progressLine.className = "rewards-row";
  progressLine.innerHTML = iconSvg("book-open");
  progressLine.append(t("parent.rwProgress", { a: rewards.lessonsCompleted, b: rewards.totalLessons, module: moduleName(rewards.tier) }));
  card.appendChild(progressLine);

  const screenTimeLine = document.createElement("p");
  screenTimeLine.className = "rewards-row";
  screenTimeLine.innerHTML = iconSvg("timer");
  screenTimeLine.append(t("parent.rwEarned", { amount: rewards.earnedAmount, unit: rewards.perLessonUnit, per: rewards.perLessonAmount }));
  card.appendChild(screenTimeLine);

  const bonusLine = document.createElement("p");
  bonusLine.className = "rewards-row rewards-row--bonus";
  if (rewards.bonusEarned) {
    bonusLine.classList.add("rewards-row--earned");
    bonusLine.innerHTML = iconSvg("gift");
    bonusLine.append(t("parent.rwBonusEarned", { amount: rewards.bonusAmount, unit: rewards.bonusUnit }));
  } else {
    bonusLine.innerHTML = iconSvg("gift");
    bonusLine.append(` Full-module bonus: ${rewards.bonusAmount} ${rewards.bonusUnit} (${rewards.totalLessons - rewards.lessonsCompleted} lessons to go)`);
  }
  card.appendChild(bonusLine);

  card.hidden = false;
}

function renderDay(day) {
  const details = document.createElement("details");
  details.className = "parent-view-day";

  const summary = document.createElement("summary");
  const droppedNote = day.turnsDroppedToday > 0 ? t("parent.dayTrimmed", { n: day.turnsDroppedToday }) : "";
  summary.textContent = t("parent.dayMessages", { date: day.date, n: day.turns.length, note: droppedNote });
  details.appendChild(summary);

  const transcript = document.createElement("div");
  transcript.className = "parent-view-transcript";
  for (const turn of day.turns) {
    const line = document.createElement("p");
    line.className = `parent-view-line parent-view-line--${turn.role}`;
    const time = new Date(turn.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    line.textContent = `[${time}] ${turn.role === "user" ? t("parent.roleChild") : t("parent.roleMascot")}: ${turn.text}`;
    transcript.appendChild(line);
  }
  details.appendChild(transcript);

  return details;
}
