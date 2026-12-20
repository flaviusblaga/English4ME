import { initAuth, signIn, signOut, getAccessToken, whenGoogleReady, restoreSession } from "./auth.js";
import { getOrCreateState } from "./drive.js";
import { initChat } from "./chat.js";
import { initLessons, flushLessonProgress, applyPendingResets } from "./lessons.js";
import { initReading } from "./reading.js";
import {
  getProfile,
  MEMBERS,
  membersForEmail,
  getMember,
  getMemberPlacement,
  clearMemberPlacement,
  getMemberSchoolPlacement,
  clearMemberSchoolPlacement,
  getMemberAvatar,
  setMemberAvatar,
  avatarOptionsFor,
  isSuperAdmin,
} from "./profile.js";
import { fetchMyFamily, adminListFamilies, adminSaveFamily, adminDeleteFamily, fetchMemberSchool } from "./worker-client.js";
import { gradeHasContent, tierForGrade, GRADE_LABELS } from "./school.js";
import { getRememberedProfileId, rememberProfileId } from "./profile-picker.js";
import { loadFamilyRewards } from "./rewards.js";
import { initParentView, setParentChildren, setAllFamiliesChildren } from "./parent-view.js";
import { FAMILIES } from "./families.data.js";
import { initPwa } from "./pwa.js";
import { initPlacement } from "./placement.js";
import { initSchoolPlacement, placementBelowFloor } from "./school-placement.js";
import { iconSvg, hydrateIcons } from "./icons.js";
import { createMascot } from "./mascot.js";
import { t, moduleName, profileTagLabel, hydrateStrings } from "./i18n.js";

let currentUser = null; // { email, name } — set after sign-in, used once a profile is picked
let currentSession = null; // { accessToken, userEmail, displayName, fileId, state, profile } — reused across lesson<->chat navigation
let memberSchool = null; // { grade, startDate } of the current kid or teen's school year, or null
let memberSchoolByParent = false; // true when a parent set it (then the child can't retake the test)
let currentMember = null; // which family member is active — lets "Levels" return to this kid's level picker
let currentFamilyMembers = []; // members shown in the picker (static OR admin-added via KV)
// The super-admin lands on a sectioned hub (Adult / Teens / Kids / Admin) so
// they can step into each user experience or the admin area separately. This
// tracks which the hub is showing: "hub" (the four cards), or a group key
// ("adult"/"teen"/"kid") drilled into to pick a member. Non-super-admins never
// see the hub — it stays "hub" but renderProfilePicker ignores it for them.
let pickerMode = "hub";

function el(id) {
  return document.getElementById(id);
}

function showScreen(name) {
  el("screen-login").hidden = name !== "login";
  el("screen-profile-picker").hidden = name !== "profile-picker";
  el("screen-level-picker").hidden = name !== "level-picker";
  el("screen-placement").hidden = name !== "placement";
  el("screen-chat").hidden = name !== "chat";
  el("screen-lesson").hidden = name !== "lesson";
  el("screen-reading").hidden = name !== "reading";
  el("screen-parent-view").hidden = name !== "parent-view";
  el("screen-control-panel").hidden = name !== "control-panel";
  updateAppNav(name);
}

// The bottom tab bar is a single shared element (index.html) that we relocate
// into whichever app screen is showing, so it visually belongs to that screen
// (sticky at the bottom of the phone column). Which tabs appear depends on the
// active profile's features; login/profile-picker show no nav at all.
const NAV_TAB_BY_SCREEN = {
  chat: "nav-chat",
  lesson: "nav-home",
  reading: "nav-reading",
  "parent-view": "nav-parent",
};

function updateAppNav(screenName) {
  const nav = el("app-nav");
  const activeTab = NAV_TAB_BY_SCREEN[screenName];
  if (!currentSession || !activeTab) {
    nav.hidden = true;
    return;
  }

  const f = currentSession.profile.features;
  // Home = lessons/exercises (learners only). Chat = always. Reading = Expert.
  // Parent = the adult profile that can view children.
  el("nav-home").hidden = !(f.lessons || f.chatFirst);
  el("nav-chat").hidden = false;
  el("nav-reading").hidden = !f.reading;
  el("nav-parent").hidden = !f.canViewChildren;

  for (const id of ["nav-home", "nav-chat", "nav-reading", "nav-parent"]) {
    el(id).classList.toggle("app-nav-btn--active", id === activeTab);
  }

  el(`screen-${screenName}`).appendChild(nav); // relocate into the active screen
  nav.hidden = false;
}

function openChat(lessonWordList) {
  initChat({ ...currentSession, lessonWordList, onBackToLessons: openLessons });
  showScreen("chat");
}

// Fills the child dropdown from the signed-in adult's OWN family (derived from
// the registry, so it works for every family without hardcoding), then shows
// the parent view. A child has several emails; the first is their primary.
function openParentView() {
  // currentFamilyMembers already holds this adult's family (static or KV),
  // resolved by renderProfilePicker — so the child dropdown works for both.
  const kids = currentFamilyMembers
    .filter((m) => m.kind === "kid")
    .map((m) => ({ name: m.name, email: (m.emails || [])[0] }))
    .filter((c) => c.email);
  setParentChildren(kids);
  showScreen("parent-view");
}

// The super-admin's admin zone — billing/usage, family management and children's
// progress — deliberately separate from the parent's own learning. Reached from
// the dedicated card in the picker; other families' parents never see it.
async function openControlPanel() {
  showScreen("control-panel");

  // Billing: load the admin's OWN usage snapshot (their business profile's saved
  // state) so the figure is current even when they came straight here from the
  // picker without entering their learning zone first.
  const card = el("usage-card");
  const hint = el("cp-usage-hint");
  if (card) card.hidden = true;
  if (hint) { hint.hidden = false; hint.textContent = t("admin.loading"); }
  try {
    const me = currentFamilyMembers.find((m) => m.kind === "adult");
    if (!me) throw new Error("no-adult-profile");
    const profile = getProfile(me.profileId);
    const { data } = await getOrCreateState(getAccessToken(), {
      profileId: profile.id,
      userEmail: currentUser.email,
      displayName: me.name,
      level: profile.level,
      features: profile.features,
    });
    const snap = data && data.usageSnapshot;
    if (snap && typeof snap.estimatedCostUsd === "number") {
      fillUsageCard(snap.estimatedCostUsd, snap.budgetUsd);
      if (card) card.hidden = false;
      if (hint) hint.hidden = true;
    } else if (hint) {
      hint.hidden = false;
      hint.textContent = "Usage shows up after your first conversation in your learning area.";
    }
  } catch {
    if (hint) { hint.hidden = false; hint.textContent = "Couldn't load usage right now."; }
  }
}

// Control Panel → "Progres copii": the super-admin's CROSS-family view. Lists
// every family's children (static families from the app + admin-added KV ones,
// static winning on id like the Worker), grouped by family. The Worker
// authorises the super-admin to read/reset any of them.
async function openControlPanelProgress() {
  let all = FAMILIES;
  try {
    const kv = (await adminListFamilies()).families || [];
    const staticIds = new Set(FAMILIES.map((f) => f.id));
    all = [...FAMILIES, ...kv.filter((f) => !staticIds.has(f.id))];
  } catch {
    /* KV unreachable — fall back to the static families we already have */
  }
  setAllFamiliesChildren(all);
  showScreen("parent-view");
}

// Fills the usage card (spent / limit / percent / bar / ring) from a snapshot.
function fillUsageCard(estimatedCostUsd, budgetUsd) {
  const pct = budgetUsd > 0 ? Math.min(100, Math.round((estimatedCostUsd / budgetUsd) * 100)) : 0;
  el("usage-spent").textContent = `$${estimatedCostUsd.toFixed(2)}`;
  el("usage-limit").textContent = `/ $${budgetUsd.toFixed(2)}`;
  el("usage-pct").textContent = `${pct}%`;
  el("usage-fill").style.width = `${pct}%`;
  el("usage-ring").style.setProperty("--pct", pct);
}

async function openLessons() {
  await initLessons({ ...currentSession, onJustChat: openChat, onChatAboutIt: openChat });
  showScreen("lesson");
}

function openReading() {
  initReading({ ...currentSession, onBack: () => openChat(null) });
  showScreen("reading");
}

async function handleLogin() {
  el("login-error").hidden = true;
  el("login-btn").disabled = true;

  try {
    currentUser = await signIn();
    pickerMode = "hub";
    showScreen("profile-picker");
    await renderProfilePicker();
  } catch (err) {
    el("login-error").textContent = t("login.signInFailed", { msg: err.message });
    el("login-error").hidden = false;
  } finally {
    el("login-btn").disabled = false;
  }
}

async function renderProfilePicker() {
  const list = el("profile-picker-list");
  list.innerHTML = "";
  const remembered = getRememberedProfileId(); // now stores the last MEMBER id

  const levelLabel = { "kids-primar": "Playroom", "kids-intermediate": "Adventure", "kids-advanced": "Storytime", "kids-expert": "Mastery Cup", "teen": "Teen 14-18" };

  // The static registry is the author's own household (works offline). A family
  // added from the admin menu lives only in KV, so if the static lookup finds
  // nothing, ask the Worker for the caller's own family.
  let visibleMembers = membersForEmail(currentUser ? currentUser.email : null);
  if (visibleMembers.length === 0 && currentUser) {
    try {
      const mine = await fetchMyFamily();
      visibleMembers = mine.members || [];
    } catch {
      /* Worker unreachable — fall through to the empty-state notice below */
    }
  }
  currentFamilyMembers = visibleMembers;

  const superAdmin = !!(currentUser && isSuperAdmin(currentUser.email));
  // The standalone "Control panel" button is replaced by the hub's Admin card.
  const adminBtn = el("admin-entry-btn");
  if (adminBtn) adminBtn.hidden = true;

  if (visibleMembers.length === 0) {
    // The Worker refuses this account too, so this is an explanation rather
    // than the thing keeping them out.
    const notice = document.createElement("p");
    notice.className = "profile-picker-empty";
    notice.textContent = currentUser
      ? t("picker.notEnrolled", { email: currentUser.email })
      : t("picker.signInToSee");
    list.appendChild(notice);
    return;
  }

  const adults = visibleMembers.filter((m) => m.kind === "adult");
  const teens = visibleMembers.filter((m) => m.kind === "teen");
  const kids = visibleMembers.filter((m) => m.kind === "kid");

  // Super-admin lands on the sectioned hub (Adult / Teens / Kids / Admin), so
  // each user experience and the admin area are reached separately.
  if (superAdmin && pickerMode === "hub") {
    setPickerSub(t("sections.chooseSub"));
    renderSectionHub(list, { adults, teens, kids });
    return;
  }

  // Renders one member group (grown-ups in a row, kids in a colourful grid).
  // The kids' section gets the playful 4-mascot sticker row above the tiles —
  // the mascots live only on the kids' surfaces.
  const renderGroup = (kind, label, icon, members, render) => {
    if (!members.length) return;
    const sec = document.createElement("div");
    sec.className = "picker-section";
    sec.appendChild(sectionLabel(kind, iconSvg(icon), label));
    if (kind === "kids") sec.appendChild(kidsMascotRow());
    const wrap = document.createElement("div");
    wrap.className = kind === "kids" ? "kids-grid" : kind === "teens" ? "teen-wrap" : "adult-wrap";
    for (const m of members) wrap.appendChild(render(m));
    sec.appendChild(wrap);
    list.appendChild(sec);
  };

  if (superAdmin) {
    // Drilled into one section from the hub: a "back" link + just that group.
    setPickerSub(t("sections.choose"));
    list.appendChild(backToHubButton());
    if (pickerMode === "adult") renderGroup("adults", "Adults", "users", adults, (m) => renderAdultCard(m, remembered));
    else if (pickerMode === "teen") renderGroup("teens", "Teens", "graduation-cap", teens, (m) => renderTeenCard(m, remembered));
    else if (pickerMode === "kid") renderGroup("kids", "Kids", "smile", kids, (m) => renderKidCard(m, remembered, levelLabel));
    return;
  }

  // Everyone else: the plain grouped picker — a kid on their own account only
  // ever has their own tile, so a section renders only when it has members.
  setPickerSub(t("picker.chooseProfile"));
  renderGroup("adults", "Adults", "users", adults, (m) => renderAdultCard(m, remembered));
  renderGroup("teens", "Teens", "graduation-cap", teens, (m) => renderTeenCard(m, remembered));
  renderGroup("kids", "Kids", "smile", kids, (m) => renderKidCard(m, remembered, levelLabel));
}

// The super-admin's top-level chooser: one card per user experience (only for
// groups that have members) plus Admin. Adult/Teens/Kids drill into that
// group's tiles; Admin opens the Control Panel.
function renderSectionHub(list, groups) {
  const hub = document.createElement("div");
  hub.className = "section-hub";

  const card = (kind, icon, title, sub, onClick) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `section-card section-card--${kind}`;
    b.innerHTML =
      `<span class="section-ico">${iconSvg(icon)}</span>` +
      `<span class="section-text"><strong></strong><span class="section-sub"></span></span>` +
      `<span class="section-go">${PICKER_CHEVRON}</span>`;
    b.querySelector("strong").textContent = title;
    b.querySelector(".section-sub").textContent = sub;
    b.addEventListener("click", onClick);
    return b;
  };
  const enter = (mode) => { pickerMode = mode; renderProfilePicker(); };

  if (groups.adults.length) hub.appendChild(card("adult", "users", t("sections.adult"), t("sections.adultSub"), () => enter("adult")));
  if (groups.teens.length) hub.appendChild(card("teen", "graduation-cap", t("sections.teens"), t("sections.teensSub"), () => enter("teen")));
  if (groups.kids.length) hub.appendChild(card("kid", "smile", t("sections.kids"), t("sections.kidsSub"), () => enter("kid")));
  hub.appendChild(card("admin", "settings", t("sections.admin"), t("sections.adminSub"), () => openControlPanel()));

  list.appendChild(hub);
}

// The kids' section header: all seven Socatei on one little stage (back row +
// front row), animated with js/mascot.js. A short scene loops while the stage
// is on screen — a wave runs across the group, two of them get puzzled, then
// everyone jumps and dances — and each one reacts when tapped. The loop and the
// characters are torn down as soon as the picker re-renders the stage away.
// left/size are % of the stage width (each mascot keeps its 547:713 frame).
const KIDS_STAGE_CAST = [
  { name: "Otto", row: "back", left: 1, size: 24 },
  { name: "Maki", row: "back", left: 26, size: 24 },
  { name: "Spike", row: "back", left: 51, size: 24 },
  { name: "Rex", row: "back", left: 75, size: 24 },
  { name: "Fizz", row: "front", left: 11, size: 29 },
  { name: "Bobo", row: "front", left: 36, size: 29 },
  { name: "Sushi", row: "front", left: 61, size: 29 },
];
function kidsMascotRow() {
  const stage = document.createElement("div");
  stage.className = "kids-stage";
  const cast = KIDS_STAGE_CAST.map((c) => {
    const slot = document.createElement("div");
    slot.className = `kids-stage-slot kids-stage-slot--${c.row}`;
    slot.style.left = `${c.left}%`;
    slot.style.setProperty("--mascot-size", `calc(var(--stage-w) * ${c.size / 100})`);
    stage.appendChild(slot);
    return { ...c, m: createMascot(slot, { name: c.name.toLowerCase(), label: c.name }) };
  });
  const byName = Object.fromEntries(cast.map((c) => [c.name, c.m]));
  const leftToRight = [...cast].sort((a, b) => a.left - b.left);

  // --stage-w drives every mascot's size, so the group scales with the card.
  const sizeObserver = new ResizeObserver(() => stage.style.setProperty("--stage-w", `${stage.clientWidth}px`));
  sizeObserver.observe(stage);

  let alive = true;
  const stop = () => {
    alive = false;
    sizeObserver.disconnect();
    cast.forEach((c) => c.m.destroy());
  };
  // Waits, then reports whether the stage is still on screen (stopping if not).
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)).then(() => {
    if (alive && !stage.isConnected) stop();
    return alive;
  });
  async function scene() {
    for (const c of leftToRight) { c.m.play("wave"); if (!(await wait(260))) return; }
    if (!(await wait(1900))) return;
    byName.Spike.play("think"); byName.Fizz.play("think");
    if (!(await wait(1600))) return;
    byName.Bobo.play("oops"); byName.Bobo.say("Hmm… try again!", 1500);
    if (!(await wait(1900))) return;
    byName.Bobo.say("Got it!", 1300);
    cast.forEach((c) => c.m.play("happy"));
    if (!(await wait(2000))) return;
    for (const c of leftToRight) { c.m.play("party"); if (!(await wait(120))) return; }
    await wait(3200);
  }
  (async () => {
    if (!(await wait(500))) return;
    while (alive) await scene();
  })();
  return stage;
}

// "Back" from a drilled-in group to the four-card hub.
function backToHubButton() {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn btn-small section-back";
  b.innerHTML = `${iconSvg("arrow-left")} ${t("sections.back")}`;
  b.addEventListener("click", () => { pickerMode = "hub"; renderProfilePicker(); });
  return b;
}

function setPickerSub(text) {
  const sub = document.querySelector(".profile-picker-sub");
  if (sub) sub.textContent = text;
}

const PICKER_CHEVRON =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m9 18 6-6-6-6"/></svg>';
const PICKER_PLAY = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';

// Which of the three Socatei a sticker path shows, for the little name badge.
function mascotFromAvatar(src) {
  const m = src && src.match(/(bobo|fizz|sushi)/);
  return m ? m[1] : null;
}

// True when the chosen avatar is one of the mascot stickers (rather than a
// mum/dad/teen person sticker). Mascots are tall die-cut characters and must be
// CONTAINED whole in the small adult/teen tiles; people stickers fill/crop.
function isMascotAvatar(src) {
  return /(bobo|fizz|sushi|spike|rex|otto)-sticker/.test(src || "");
}

function sectionLabel(kind, emoji, text) {
  const span = document.createElement("span");
  span.className = `grp-label grp-label--${kind}`;
  span.innerHTML = `<span class="grp-emoji">${emoji}</span> ${text}`;
  return span;
}

// The tile is a <button>, so the "change picture" badge can't live inside it
// (button-in-button is invalid). They sit as siblings in this wrapper.
function pickerWrap(card, member) {
  const wrap = document.createElement("div");
  wrap.className = "picker-cardwrap";
  wrap.appendChild(card);
  if (avatarOptionsFor(member).length > 1) {
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "profile-avatar-edit";
    edit.innerHTML = iconSvg("pencil");
    edit.title = `Change ${member.name}'s picture`;
    edit.setAttribute("aria-label", `Change ${member.name}'s picture`);
    edit.addEventListener("click", (event) => {
      event.stopPropagation();
      openAvatarPicker(member);
    });
    wrap.appendChild(edit);
  }
  return wrap;
}

function renderAdultCard(member, remembered) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "adult-card" + (member.id === remembered ? " is-remembered" : "");
  const avatar = getMemberAvatar(member);
  const av = document.createElement("span");
  av.className = "av";
  if (avatar) {
    // A mascot is a tall die-cut sticker (character + plaque) — contain the
    // whole thing; the mum/dad torso stickers fill the round tile as before.
    if (isMascotAvatar(avatar)) av.classList.add("av--mascot");
    const img = document.createElement("img");
    img.src = avatar; img.alt = member.name;
    img.onerror = function () { this.replaceWith(document.createTextNode(member.emoji)); };
    av.appendChild(img);
  } else av.textContent = member.emoji;
  const who = document.createElement("span");
  who.className = "who";
  who.innerHTML = `<strong></strong><span class="sub">Business English</span><span class="role">Admin</span>`;
  who.querySelector("strong").textContent = member.name;
  const go = document.createElement("span");
  go.className = "go"; go.innerHTML = PICKER_CHEVRON;
  card.append(av, who, go);
  card.addEventListener("click", () => handleMemberPicked(member));
  return pickerWrap(card, member);
}

// Teens (14-18): a modern, mascot-free card — an initial in a gradient tile,
// name, and "Teen · 14-18". Uses the teen accent palette via .teen-card.
function renderTeenCard(member, remembered) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "teen-card" + (member.id === remembered ? " is-remembered" : "");

  const av = document.createElement("span");
  av.className = "teen-av";
  const avatar = getMemberAvatar(member);
  if (avatar) {
    av.classList.add("teen-av--img");
    if (isMascotAvatar(avatar)) av.classList.add("teen-av--mascot");
    const img = document.createElement("img");
    img.src = avatar; img.alt = member.name;
    img.onerror = function () {
      this.parentElement.classList.remove("teen-av--img");
      this.replaceWith(document.createTextNode((member.name[0] || "🎓").toUpperCase()));
    };
    av.appendChild(img);
  } else {
    av.textContent = (member.name[0] || "🎓").toUpperCase();
  }

  const who = document.createElement("span");
  who.className = "who";
  who.innerHTML = `<strong></strong><span class="sub">${t("picker.teenTag")}</span>`;
  who.querySelector("strong").textContent = member.name;

  const go = document.createElement("span");
  go.className = "teen-go";
  go.innerHTML = PICKER_CHEVRON;

  card.append(av, who, go);
  card.addEventListener("click", () => handleMemberPicked(member));
  return pickerWrap(card, member);
}

function renderKidCard(member, remembered, levelLabel) {
  const card = document.createElement("button");
  card.type = "button";
  const avatar = getMemberAvatar(member);
  const mascot = mascotFromAvatar(avatar);
  card.className = "kid-card" + (mascot ? ` kid-card--${mascot}` : "") + (member.id === remembered ? " is-remembered" : "");

  const stick = document.createElement("span");
  stick.className = "stick";
  if (avatar) {
    const img = document.createElement("img");
    img.src = avatar; img.alt = member.name;
    img.onerror = function () { this.replaceWith(document.createTextNode(member.emoji)); };
    stick.appendChild(img);
  } else stick.textContent = member.emoji;

  const name = document.createElement("span");
  name.className = "kname"; name.textContent = member.name;

  const placed = getMemberPlacement(member.id);
  const lvl = document.createElement("span");
  lvl.className = "klvl";
  lvl.textContent = placed ? (levelLabel[placed] || t("picker.kidLevelSet")) : t("picker.kidLevelUnset");

  const go = document.createElement("span");
  go.className = "kgo"; go.innerHTML = PICKER_PLAY;

  card.append(stick, name);
  if (mascot) {
    const badge = document.createElement("span");
    badge.className = "kid-badge"; badge.textContent = mascot.toUpperCase();
    card.appendChild(badge);
  }
  card.append(lvl, go);
  card.addEventListener("click", () => handleMemberPicked(member));
  return pickerWrap(card, member);
}

// Lets a child pick which Socatel represents them, and a grown-up pick a
// mum/dad tile. Cosmetic and per-device (same as the placement memory), so
// there is no Drive write and nothing to undo server-side.
function openAvatarPicker(member) {
  const overlay = el("avatar-picker");
  const grid = el("avatar-picker-grid");
  el("avatar-picker-title").textContent =
    member.kind === "kid" ? `Who represents you, ${member.name}?` : `Choose a picture for ${member.name}`;
  grid.innerHTML = "";

  const current = getMemberAvatar(member);
  for (const option of avatarOptionsFor(member)) {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "avatar-choice";
    if (option.img === current) choice.classList.add("avatar-choice--active");

    const img = document.createElement("img");
    img.src = option.img;
    img.alt = option.name;
    const name = document.createElement("span");
    name.textContent = option.name;
    choice.append(img, name);

    choice.addEventListener("click", () => {
      setMemberAvatar(member.id, option.id);
      overlay.hidden = true;
      renderProfilePicker();
    });
    grid.appendChild(choice);
  }

  overlay.hidden = false;
  // Move focus into the dialog so keyboard/screen-reader users land inside it.
  el("avatar-picker-close").focus();
}

// ---- Super-admin family manager ----------------------------------------
// Admin is reached from the hub's Admin card (renderSectionHub); the Worker
// re-checks super-admin on every call, so the client gating is convenience,
// not security.
function closeAdminMenu() {
  el("admin-panel").hidden = true;
}

async function openAdminMenu() {
  el("admin-panel").hidden = false;
  el("admin-panel-close").focus(); // move focus into the dialog
  await renderFamilyList();
}

async function renderFamilyList() {
  const body = el("admin-panel-body");
  el("admin-panel-title").textContent = t("admin.titleList");
  body.innerHTML = `<p class="hint">${t("admin.loading")}</p>`;

  let families;
  try {
    families = (await adminListFamilies()).families || [];
  } catch (err) {
    body.innerHTML = "";
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = err.code === "forbidden" ? t("admin.forbidden") : t("admin.error", { msg: err.message });
    body.appendChild(p);
    return;
  }

  body.innerHTML = "";
  const add = document.createElement("button");
  add.type = "button";
  add.className = "btn btn-primary admin-add-btn";
  add.innerHTML = `${iconSvg("plus")} ${t("admin.add")}`;
  add.addEventListener("click", () => openFamilyForm(null));
  body.appendChild(add);

  if (!families.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t("admin.empty");
    body.appendChild(p);
  }

  for (const fam of families) {
    const counts = { adult: 0, teen: 0, kid: 0 };
    for (const m of fam.members) counts[m.kind] = (counts[m.kind] || 0) + 1;

    const row = document.createElement("div");
    row.className = "admin-fam-row";
    const info = document.createElement("div");
    info.className = "admin-fam-info";
    const strong = document.createElement("strong");
    strong.textContent = fam.name;
    const small = document.createElement("small");
    small.textContent = t("admin.counts", { a: counts.adult, t: counts.teen, k: counts.kid });
    info.append(strong, small);

    const edit = document.createElement("button");
    edit.type = "button"; edit.className = "btn btn-small";
    edit.textContent = t("admin.edit");
    edit.addEventListener("click", () => openFamilyForm(fam));

    const del = document.createElement("button");
    del.type = "button"; del.className = "btn btn-small admin-del-btn";
    del.innerHTML = iconSvg("trash-2");
    del.setAttribute("aria-label", t("admin.deleteAria", { name: fam.name }));
    del.addEventListener("click", () => confirmDeleteFamily(fam));

    row.append(info, edit, del);
    body.appendChild(row);
  }
}

// A member line is "email" or "Nume, email" — the name is optional.
function membersToLines(members, kind) {
  return members
    .filter((m) => m.kind === kind)
    .map((m) => {
      const email = (m.emails || []).join(", ");
      const auto = new RegExp("^(Parent|Teen|Child) \\d+$").test(m.name || "");
      return m.name && !auto ? `${m.name}, ${email}` : email;
    })
    .join("\n");
}

function parseCategory(text, kind) {
  return String(text || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(",").map((s) => s.trim());
      if (parts.length >= 2 && parts[parts.length - 1].includes("@")) {
        return { kind, name: parts.slice(0, -1).join(", "), emails: [parts[parts.length - 1]] };
      }
      return { kind, emails: [parts[parts.length - 1]] };
    });
}

function openFamilyForm(fam) {
  const body = el("admin-panel-body");
  el("admin-panel-title").textContent = fam ? t("admin.famEdit") : t("admin.famNew");
  body.innerHTML = "";

  const cats = [
    ["adult", `${iconSvg("users")} ${t("admin.catAdult")}`, "un email pe linie (sau: Nume, email)"],
    ["teen", `${iconSvg("graduation-cap")} ${t("admin.catTeen")}`, "un email pe linie"],
    ["kid", `${iconSvg("smile")} ${t("admin.catKid")}`, "un email pe linie"],
  ];

  const nameRow = fieldRow("Numele familiei", `<input id="af-name" type="text" maxlength="60" placeholder="ex: Familia Popescu" />`);
  body.appendChild(nameRow);
  el("af-name").value = fam ? fam.name : "";

  for (const [kind, label, hint] of cats) {
    const row = fieldRow(label, `<textarea id="af-${kind}" rows="3" placeholder="${hint}"></textarea>`);
    body.appendChild(row);
    if (fam) el(`af-${kind}`).value = membersToLines(fam.members, kind);
  }

  const opts = document.createElement("div");
  opts.className = "admin-toggles";
  opts.innerHTML = `
    <label><input type="checkbox" id="af-drive" /> ${t("admin.optDrive")}</label>
    <label><input type="checkbox" id="af-mirror" /> ${t("admin.optMirror")}</label>`;
  body.appendChild(opts);
  el("af-drive").checked = fam ? fam.driveReport !== false : true;
  el("af-mirror").checked = fam ? fam.progressMirror === true : false;

  const status = document.createElement("p");
  status.id = "af-status"; status.className = "hint"; status.hidden = true;
  body.appendChild(status);

  const actions = document.createElement("div");
  actions.className = "admin-form-actions";
  const save = document.createElement("button");
  save.type = "button"; save.className = "btn btn-primary";
  save.textContent = t("admin.save");
  save.addEventListener("click", () => saveFamilyForm(fam, save));
  const back = document.createElement("button");
  back.type = "button"; back.className = "btn btn-small";
  back.innerHTML = `${iconSvg("arrow-left")} ${t("admin.back")}`;
  back.addEventListener("click", renderFamilyList);
  actions.append(back, save);
  body.appendChild(actions);
}

function fieldRow(labelHtml, innerHtml) {
  const row = document.createElement("div");
  row.className = "admin-field";
  const label = document.createElement("label");
  // labelHtml is a trusted constant (may include an inline icon SVG).
  label.innerHTML = labelHtml;
  row.appendChild(label);
  const holder = document.createElement("div");
  holder.innerHTML = innerHtml;
  row.appendChild(holder.firstElementChild);
  return row;
}

async function saveFamilyForm(fam, button) {
  const status = el("af-status");
  const members = [
    ...parseCategory(el("af-adult").value, "adult"),
    ...parseCategory(el("af-teen").value, "teen"),
    ...parseCategory(el("af-kid").value, "kid"),
  ];
  const payload = {
    id: fam ? fam.id : undefined,
    name: el("af-name").value,
    driveReport: el("af-drive").checked,
    progressMirror: el("af-mirror").checked,
    members,
  };

  button.disabled = true;
  status.hidden = false;
  status.textContent = t("admin.saving");
  try {
    await adminSaveFamily(payload);
    await renderFamilyList();
  } catch (err) {
    status.textContent = err.message || t("admin.saveFail");
    button.disabled = false;
  }
}

async function confirmDeleteFamily(fam) {
  if (!confirm(`Delete the family "${fam.name}"? Its members will no longer be able to access the app.`)) return;
  try {
    await adminDeleteFamily(fam.id);
    await renderFamilyList();
  } catch (err) {
    alert(`Couldn't delete: ${err.message}`);
  }
}

// A member tap: adults go straight to their Business profile; a kid takes the
// placement test the first time (which only RECOMMENDS a level), then always
// lands on the level picker where EVERY level is open — the recommendation is
// just highlighted, never a lock.
async function handleMemberPicked(member) {
  // `member` is the object the card closed over (works for static AND
  // admin-added KV members, which getMember could not resolve).
  currentMember = member;
  rememberProfileId(member.id);

  // Adults map to one fixed profile: straight in.
  if (member.kind === "adult") {
    loadSession(getProfile(member.profileId), member.name);
    return;
  }

  // Kids and teens follow a school year. A grade a parent set wins; otherwise
  // the one the school placement test gave (the child's grade is the ceiling).
  memberSchool = null;
  memberSchoolByParent = false;
  try {
    const { school } = await fetchMemberSchool(member.id);
    if (school && gradeHasContent(school.grade)) {
      memberSchool = school;
      memberSchoolByParent = true;
    }
  } catch {
    /* best-effort: without it the child's own placement applies */
  }
  if (!memberSchool) {
    let placed = getMemberSchoolPlacement(member.id);
    // An older test could place a high-school student below grade 8 (as low
    // as the preparatory year); such a result is dropped and the test taken again.
    if (placementBelowFloor(placed, member.kind)) {
      clearMemberSchoolPlacement(member.id);
      placed = null;
    }
    if (placed && gradeHasContent(placed.grade)) memberSchool = { grade: placed.grade, startDate: placed.startDate };
  }
  if (memberSchool) {
    showLevelPicker(member, null);
  } else {
    startSchoolPlacement(member);
  }
}

function startSchoolPlacement(member) {
  initSchoolPlacement({
    member,
    onDone: (placement) => {
      memberSchool = { grade: placement.grade, startDate: placement.startDate };
      memberSchoolByParent = false;
      showLevelPicker(member, null);
    },
  });
  showScreen("placement");
}

// Clears the current kid's saved placement and runs the test again from the
// start (reached via the "Reia testul" button on the level picker).
function retakePlacement() {
  if (!currentMember || (currentMember.kind !== "kid" && currentMember.kind !== "teen")) return;
  if (memberSchoolByParent) return;
  clearMemberSchoolPlacement(currentMember.id);
  clearMemberPlacement(currentMember.id);
  memberSchool = null;
  startSchoolPlacement(currentMember);
}

// The four kid levels, always all selectable. The test result only decides
// which one wears the "Recomandat" badge.
const KID_LEVELS = ["kids-primar", "kids-intermediate", "kids-advanced", "kids-expert"];
const LEVEL_LABEL = { "kids-primar": "Playroom", "kids-intermediate": "Adventure", "kids-advanced": "Storytime", "kids-expert": "Mastery Cup", "teen": "Teen 14-18" };

// The four levels, re-skinned as adventure "modules". Each maps 1:1 onto a
// profile id — same content underneath, playful framing on top. `mascot` is a
// sticker filename, or "cup" for the trophy (Expert has no mascot).
const MODULES = {
  "kids-primar":       { m: "playroom", label: "Playroom with Bobo",   sub: "Play, learn, and talk with Bobo!",        mascot: "bobo" },
  "kids-intermediate": { m: "adventure", label: "Adventure with Fizz",  sub: "Explore, discover, and get curious!",       mascot: "fizz" },
  "kids-advanced":     { m: "storytime", label: "Storytime with Sushi", sub: "Read, listen, and imagine the stories!",  mascot: "sushi" },
  "kids-expert":       { m: "mastery",   label: "Mastery Cup",          sub: "Advanced challenges to become a champion!",   mascot: "cup" },
};

function showLevelPicker(member, recommendedProfileId) {
  currentMember = member;
  el("level-picker-title").textContent = t("picker.levelTitle", { name: member.name });
  const sub = el("level-picker-sub");
  if (sub) sub.textContent = t(memberSchool ? "schoolPlace.pickerSub" : "schoolPlace.levelSub");

  const list = el("level-picker-list");
  list.innerHTML = "";
  list.className = "module-list"; // switch the container off the old card grid

  // The school year comes first; the earlier modules stay below as extra practice.
  if (memberSchool) {
    const base = getProfile("kids-school");
    const isTeen = member.kind === "teen";
    const profile = {
      ...base,
      contentTier: tierForGrade(memberSchool.grade),
      school: memberSchool,
      teenLook: isTeen,
      features: isTeen ? { ...base.features, mascots: false } : base.features,
    };
    const card = document.createElement("button");
    card.type = "button";
    card.className = "mod-card mod-card--playroom mod-card--school";
    const art = document.createElement("span");
    art.className = "mod-art";
    const img = document.createElement("img");
    img.src = "assets/socatei/bobo-sticker.png";
    img.alt = "";
    img.onerror = function () { this.replaceWith(document.createTextNode("🏫")); };
    art.appendChild(img);
    const txt = document.createElement("span");
    txt.className = "mod-txt";
    const h = document.createElement("strong");
    h.textContent = t("school.moduleTitle");
    const p = document.createElement("span");
    p.className = "mod-sub";
    p.textContent = t("school.moduleSub", { grade: GRADE_LABELS[memberSchool.grade] || memberSchool.grade });
    txt.append(h, p);
    const chev = document.createElement("span");
    chev.className = "mod-chev";
    chev.innerHTML = PICKER_CHEVRON;
    card.append(art, txt, chev);
    card.addEventListener("click", () => loadSession(profile, member.name));
    list.appendChild(card);
    const retake = el("level-picker-retake-btn");
    if (retake) retake.hidden = memberSchoolByParent;

    const extra = document.createElement("p");
    extra.className = "hint module-extra-label";
    extra.textContent = t("schoolPlace.extra");
    list.appendChild(extra);
    if (member.kind === "teen") {
      const teen = getProfile("teen");
      const tc = document.createElement("button");
      tc.type = "button";
      tc.className = "mod-card mod-card--mastery";
      const tart = document.createElement("span");
      tart.className = "mod-art mod-art--cup";
      tart.textContent = "🎓";
      const ttxt = document.createElement("span");
      ttxt.className = "mod-txt";
      const th = document.createElement("strong");
      th.textContent = LEVEL_LABEL.teen;
      const tp = document.createElement("span");
      tp.className = "mod-sub";
      tp.textContent = teen.description;
      ttxt.append(th, tp);
      const tchev = document.createElement("span");
      tchev.className = "mod-chev";
      tchev.innerHTML = PICKER_CHEVRON;
      tc.append(tart, ttxt, tchev);
      tc.addEventListener("click", () => loadSession(teen, member.name));
      list.appendChild(tc);
      showScreen("level-picker");
      return;
    }
  } else {
    const retakeBtn = el("level-picker-retake-btn");
    if (retakeBtn) retakeBtn.hidden = false;
  }

  for (const levelId of KID_LEVELS) {
    const profile = getProfile(levelId);
    const mod = MODULES[levelId];

    const card = document.createElement("button");
    card.type = "button";
    card.className = `mod-card mod-card--${mod.m}`;
    if (levelId === recommendedProfileId) card.classList.add("mod-card--recommended");

    const art = document.createElement("span");
    art.className = "mod-art";
    if (mod.mascot === "cup") {
      art.textContent = "🏆";
      art.classList.add("mod-art--cup");
    } else {
      const img = document.createElement("img");
      img.src = `assets/socatei/${mod.mascot}-sticker.png`;
      img.alt = mod.label;
      img.onerror = function () { this.replaceWith(document.createTextNode("🐾")); };
      art.appendChild(img);
    }

    const txt = document.createElement("span");
    txt.className = "mod-txt";
    const h = document.createElement("strong");
    h.textContent = mod.label;
    if (levelId === recommendedProfileId) {
      const badge = document.createElement("span");
      badge.className = "mod-reco";
      badge.innerHTML = `${iconSvg("star")} ${t("picker.recommended")}`;
      h.appendChild(badge);
    }
    const p = document.createElement("span");
    p.className = "mod-sub";
    p.textContent = mod.sub;
    txt.append(h, p);

    const chev = document.createElement("span");
    chev.className = "mod-chev";
    chev.innerHTML = PICKER_CHEVRON;

    card.append(art, txt, chev);
    card.addEventListener("click", () => loadSession(profile, member.name));
    list.appendChild(card);
  }

  showScreen("level-picker");
}

// Opens a profile for the current Google account, showing `displayName` (the
// member's name) in the UI. Drive state + parent-progress stay keyed by the
// account email + profileId, so each level keeps its own saved progress.
async function loadSession(profile, displayName) {
  const accessToken = getAccessToken();

  // Everything from here can hit the network (Google Drive). If any of it fails
  // — most often because Google Drive access was not granted at sign-in — the
  // tap on a level used to do NOTHING (silent rejected promise). Now it shows a
  // clear message instead of a dead tap. See showSessionError.
  try {
  // The family's own reward scheme, fetched before any screen is drawn so the
  // child never sees the coded defaults flash and then change. Best-effort by
  // design — loadFamilyRewards swallows its own errors and keeps the defaults.
  await loadFamilyRewards();
  const { fileId, data } = await getOrCreateState(accessToken, {
    profileId: profile.id,
    userEmail: currentUser.email,
    displayName,
    level: profile.level,
    features: profile.features,
  });

  document.body.className = `profile-${profile.id}${profile.features.mascots ? " mascot-theme" : ""}`;
  // Drives the whole visual theme, scoped in CSS to [data-usertype="…"]:
  //   adult → premium dark dashboard · teen → modern purple/teal · child → playful.
  const isAdult = profile.id === "business-conversational";
  document.body.dataset.usertype = isAdult ? "adult" : profile.contentTier === "teen" || profile.teenLook ? "teen" : "child";

  el("current-user-name").textContent = displayName;
  el("current-profile-name").textContent = profileTagLabel(profile);
  // Adults get their cartoon avatar in the header; kids keep the plain initial.
  const headerAv = el("header-avatar");
  const headerAvatar = currentMember ? getMemberAvatar(currentMember) : null;
  if (isAdult && headerAvatar) {
    headerAv.textContent = "";
    const img = document.createElement("img");
    img.src = headerAvatar; img.alt = displayName;
    img.onerror = function () { this.parentElement.textContent = (displayName[0] || "?").toUpperCase(); };
    headerAv.appendChild(img);
  } else {
    headerAv.textContent = (displayName[0] || "?").toUpperCase();
  }
  el("view-child-progress-btn").hidden = !profile.features.canViewChildren;
  el("reading-btn").hidden = !profile.features.reading;

  currentSession = {
    accessToken,
    userEmail: currentUser.email,
    displayName,
    fileId,
    state: data,
    profile,
    // The child's chosen mascot sticker (bobo/fizz/…-sticker.png) — the lesson
    // screen's "continue" card shows it, so the dashboard uses the same avatar
    // the child picked in the picker, not a generic placeholder.
    avatar: currentMember ? getMemberAvatar(currentMember) : null,
  };

  // Apply any lesson reset a parent queued for this child, BEFORE the first
  // screen renders, so the module already reflects it. Best-effort (own errors
  // swallowed) and a no-op for the adult profile.
  await applyPendingResets(currentSession);

  // Mascot tiers land on the lesson menu; chat-first tiers (Advanced/Expert)
  // land in conversation, with exercises reachable from the chat header.
  if (profile.features.lessons && !profile.features.chatFirst) {
    openLessons();
  } else {
    openChat(null);
  }
  } catch (err) {
    console.error("loadSession failed:", err);
    showSessionError(err);
  }
}

// A visible, dismissible error when opening a level fails (instead of a dead
// tap). A 401/403 almost always means Google Drive access was not granted at
// sign-in, so we lead with the fix for that; other failures show the raw reason.
function showSessionError(err) {
  const status = err && (err.status || err.code);
  const looksLikePermission =
    status === 401 || status === 403 || /permission|scope|drive|forbidden|unauthor/i.test(String(err && err.message));

  let box = el("session-error");
  if (!box) {
    box = document.createElement("div");
    box.id = "session-error";
    box.className = "session-error";
    document.body.appendChild(box);
  }
  const detail = (err && (err.message || err.toString())) || "unknown";
  box.innerHTML =
    `<div class="session-error-box">` +
    `<strong>Couldn't open the lessons 😕</strong>` +
    (looksLikePermission
      ? `<p>The app didn't get access to Google Drive (that's where progress is saved).</p>` +
        `<p><b>If this is a child account with parental controls</b> (Family Link), Google won't allow this access — ` +
        `sign in with a <b>regular</b> Google account (the same one as on the tablet). That way progress syncs across both.</p>` +
        `<p>Otherwise: sign out and back in, and on the Google screen <b>check the Google Drive permission</b>.</p>`
      : `<p>A network error occurred. Check your internet and try again.</p>`) +
    `<p class="session-error-detail"></p>` +
    `<div class="session-error-actions">` +
    `<button type="button" id="session-error-signout" class="btn btn-primary">Sign out and back in</button>` +
    `<button type="button" id="session-error-close" class="btn btn-small">Close</button>` +
    `</div></div>`;
  // The error detail comes from an Error/Worker message — set it as text, never
  // HTML, so a message that happens to contain markup can't be injected.
  box.querySelector(".session-error-detail").textContent = detail;
  box.hidden = false;
  el("session-error-signout").onclick = handleLogout;
  el("session-error-close").onclick = () => { box.hidden = true; };
}

function handleLogout() {
  signOut();
  currentUser = null;
  currentSession = null;
  currentMember = null;
  document.body.className = "";
  document.body.dataset.usertype = "child";
  showScreen("login");
}

// "Alt membru" — back to the family picker (switch who's practicing).
function goToMemberPicker() {
  flushLessonProgress(); // save any half-finished lesson before leaving the tier
  document.body.className = "";
  document.body.dataset.usertype = "child";
  currentMember = null;
  pickerMode = "hub"; // return to the sectioned hub (super-admin), not a sub-list
  renderProfilePicker();
  showScreen("profile-picker");
}

// The header "Levels"/home button. For a kid it returns to their level picker
// so they can freely switch level; for an adult (no levels) it goes back to the
// family picker.
function goHome() {
  flushLessonProgress(); // save any half-finished lesson before leaving the tier
  document.body.className = "";
  document.body.dataset.usertype = "child";
  if (currentMember && (currentMember.kind === "kid" || currentMember.kind === "teen")) {
    showLevelPicker(currentMember, memberSchool ? null : getMemberPlacement(currentMember.id));
  } else {
    goToMemberPicker();
  }
}

// Same toggle pattern as the badges panel — the gear button shows/hides a
// small row of rarely-used controls (voice, debug, sign out).
function wireSettingsToggle(btnId, panelId) {
  el(btnId).addEventListener("click", () => {
    const panel = el(panelId);
    panel.hidden = !panel.hidden;
    el(btnId).setAttribute("aria-pressed", String(!panel.hidden));
  });
}

// Restore a previous session so a refresh never forces a manual re-login. The
// cached access token is reused directly — no Google call, no popup — so this
// is instant and reliable. Only an explicit "Sign out", or the token expiring
// (~1h), ends it. Returns true if a session was restored.
function restoreOrShowLogin() {
  const restored = restoreSession();
  if (restored) {
    currentUser = restored;
    pickerMode = "hub";
    renderProfilePicker();
    showScreen("profile-picker");
    return true;
  }
  showScreen("login");
  return false;
}

// ---------- Theme (light / dark) ----------
// The inline <head> script has already set <html data-theme> for first paint
// (from the saved choice, else the system setting). Here we keep it in sync,
// label the toggle buttons, and follow the system live until the user picks.
const THEME_KEY = "e4me-theme";

function storedThemePref() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

function effectiveTheme() {
  // Default is DARK (the premium brand look); the system preference is no longer
  // followed — only an explicit saved choice overrides the dark default.
  return document.documentElement.getAttribute("data-theme")
    || storedThemePref()
    || "dark";
}

// Each toggle button offers the OPPOSITE of the current theme (what a tap does).
function updateThemeToggleLabels(theme) {
  const dark = theme === "dark";
  const label = dark
    ? `${iconSvg("sun")} ${t("settings.themeLight")}`
    : `${iconSvg("moon")} ${t("settings.themeDark")}`;
  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.innerHTML = label;
    btn.setAttribute("aria-pressed", dark ? "true" : "false");
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  // Brand chrome colour: Ink in dark, Signal Orange in light.
  if (meta) meta.setAttribute("content", theme === "dark" ? "#07090A" : "#0D2629");
  updateThemeToggleLabels(theme);
}

function toggleTheme() {
  const next = effectiveTheme() === "dark" ? "light" : "dark";
  try { localStorage.setItem(THEME_KEY, next); } catch { /* private mode: session only */ }
  applyTheme(next);
}

function initTheme() {
  applyTheme(effectiveTheme());
  document.querySelectorAll(".theme-toggle").forEach((btn) => btn.addEventListener("click", toggleTheme));
  // The app defaults to dark and no longer follows the system setting live; only
  // the explicit toggle (saved to localStorage) changes the theme from here.
}

window.addEventListener("DOMContentLoaded", async () => {
  hydrateIcons(); // swap every data-icon placeholder in the static markup for its SVG
  hydrateStrings(); // fill every data-i18n label in the static markup
  initTheme(); // label + wire the light/dark toggle; theme itself is already set
  el("login-btn").addEventListener("click", handleLogin);
  el("logout-btn").addEventListener("click", handleLogout);
  el("avatar-picker-close").addEventListener("click", () => {
    el("avatar-picker").hidden = true;
  });
  // The super-admin's picker entry now opens the whole Control Panel (billing +
  // families + progress), not the family modal directly.
  el("admin-entry-btn").addEventListener("click", openControlPanel);
  el("control-panel-back-btn").addEventListener("click", goToMemberPicker);
  el("cp-families-btn").addEventListener("click", openAdminMenu);
  el("cp-progress-btn").addEventListener("click", openControlPanelProgress);
  el("admin-panel-close").addEventListener("click", closeAdminMenu);
  el("admin-panel").addEventListener("click", (event) => {
    if (event.target === el("admin-panel")) closeAdminMenu();
  });
  // Tapping the dimmed area closes it too — the panel itself must not, or
  // every tap inside the chooser would dismiss it.
  el("avatar-picker").addEventListener("click", (event) => {
    if (event.target === el("avatar-picker")) el("avatar-picker").hidden = true;
  });
  el("lesson-logout-btn").addEventListener("click", handleLogout);
  el("view-child-progress-btn").addEventListener("click", openParentView);
  el("reading-btn").addEventListener("click", openReading);
  el("home-btn").addEventListener("click", goHome);
  el("lesson-home-btn").addEventListener("click", goHome);
  el("level-picker-back-btn").addEventListener("click", goToMemberPicker);
  el("level-picker-retake-btn").addEventListener("click", retakePlacement);

  // Bottom tab bar
  el("nav-home").addEventListener("click", openLessons);
  el("nav-chat").addEventListener("click", () => openChat(null));
  el("nav-reading").addEventListener("click", openReading);
  el("nav-parent").addEventListener("click", openParentView);
  wireSettingsToggle("settings-btn", "settings-panel");
  wireSettingsToggle("lesson-settings-btn", "lesson-settings-panel");
  el("parent-view-back-btn").addEventListener("click", () => {
    showScreen("chat");
  });
  initParentView();
  initPwa();

  // Escape closes whichever overlay dialog is open (most-nested first), so
  // keyboard users aren't trapped. Mirrors the existing tap-the-backdrop close.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const avatar = el("avatar-picker");
    const admin = el("admin-panel");
    if (avatar && !avatar.hidden) { avatar.hidden = true; return; }
    if (admin && !admin.hidden) { closeAdminMenu(); return; }
  });

  // Restore instantly from the cached token — no Google needed, so a refresh
  // never bounces you to the login screen while the token is still valid.
  restoreOrShowLogin();

  // Google's script is only needed for a fresh sign-in (first time, or after the
  // token expires). Load it in the background and keep the button disabled until
  // the token client exists, so a first-time click can't fire too early.
  el("login-btn").disabled = true;
  whenGoogleReady()
    .then(() => {
      initAuth();
      el("login-btn").disabled = false;
    })
    .catch((err) => {
      console.error("Auth init failed:", err);
      el("login-btn").disabled = false;
    });
});
