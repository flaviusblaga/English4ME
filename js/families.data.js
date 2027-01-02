// Family RULES shared by the browser and the Worker: defaults, lookups and the
// validation of a family typed into the admin menu. Pure functions, no people.
//
// This file is PUBLIC (GitHub repo + live site), so it must never hold a real
// name or email address. The people live only on the server:
//   • the author's own household and the super-admin accounts in the Worker's
//     src/families.home.js (that source is not in this repo);
//   • every invited family in the Worker's KV, managed from the admin menu.
// The browser asks the Worker for the signed-in account's OWN family
// (GET /me/family, see js/my-family.js). Every access decision is made by the
// Worker against a Google-verified email.
//
// ADDING A FAMILY: admin menu in the app. Each address must also be a Test user
// in Google Cloud Console (OAuth consent screen → Audience → Test users), and
// the family gets PRIVACY-FAMILIES.md before anything is switched on.

// What a family gets when it does not say otherwise. Parents can change their
// own family's numbers from inside the app (Worker-stored, see progress.js);
// this is only the starting point.
export const DEFAULT_REWARDS = {
  perLesson: { amount: 20, unit: "tech minutes" },
  moduleBonus: { beginner: 50, intermediate: 100, advanced: 150, expert: 200, unit: "lei" },
};

export function normEmail(email) {
  return String(email || "").trim().toLowerCase();
}

// Returns { family, member } for a known address, or null for anyone else.
// A null result must always mean "no access" — never a default membership.
export function lookupEmailIn(families, email) {
  const needle = normEmail(email);
  if (!needle) return null;
  for (const family of families) {
    for (const member of family.members) {
      if ((member.emails || []).some((e) => normEmail(e) === needle)) return { family, member };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Admin: dynamically-added families (stored in the Worker's KV, managed from
// the in-app admin menu). The functions below are pure — they validate and
// shape a family, and the Worker is the ONLY place that persists/reads KV and
// enforces who may call them.
// ---------------------------------------------------------------------------

const KID_KINDS = ["adult", "teen", "kid"];
const PROFILE_BY_KIND = { adult: "business-conversational", teen: "teen" }; // kid → placement decides

function slugify(name) {
  return String(name || "")
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "") // strip diacritics
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32) || "familie";
}

function looksLikeEmail(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || "").trim());
}

// Turns raw admin input into a clean family object, or returns an error. This
// is the security-critical gate: it rejects an email that already belongs to
// ANOTHER family, so a new family can never be used to reach an existing one's
// data. `existingFamilies` is the full registry EXCEPT the one being edited.
//
// input: { id?, name, progressMirror?, driveReport?, members: [{ kind, name?, emails: [] }] }
export function normalizeFamily(input, existingFamilies) {
  if (!input || typeof input !== "object") return { ok: false, error: "Missing data." };

  const name = String(input.name || "").trim().slice(0, 60);
  if (!name) return { ok: false, error: "The family needs a name." };

  // A stable id: keep the given one (edit), else derive a unique slug.
  const usedIds = new Set((existingFamilies || []).map((f) => f.id));
  let id = String(input.id || "").trim();
  if (!id) {
    const base = slugify(name);
    id = base;
    let n = 2;
    while (usedIds.has(id)) id = `${base}-${n++}`;
  }

  // Every email already claimed by another family — collision is forbidden.
  const taken = new Map(); // normEmail -> familyId
  for (const fam of existingFamilies || []) {
    for (const m of fam.members || []) {
      for (const e of m.emails || []) taken.set(normEmail(e), fam.id);
    }
  }

  const rawMembers = Array.isArray(input.members) ? input.members : [];
  const members = [];
  const seenInThisFamily = new Set();
  const counters = { adult: 0, teen: 0, kid: 0 };
  const defaultName = { adult: "Parent", teen: "Teen", kid: "Child" };

  for (const rm of rawMembers) {
    const kind = KID_KINDS.includes(rm && rm.kind) ? rm.kind : null;
    if (!kind) continue;

    const emails = [];
    for (const e of Array.isArray(rm.emails) ? rm.emails : []) {
      const ne = normEmail(e);
      if (!ne) continue;
      if (!looksLikeEmail(ne)) return { ok: false, error: `Invalid address: ${e}` };
      if (taken.has(ne)) return { ok: false, error: `The address ${ne} is already in the family "${taken.get(ne)}".` };
      if (seenInThisFamily.has(ne)) continue; // dedupe within the family
      seenInThisFamily.add(ne);
      emails.push(ne);
    }
    if (!emails.length) continue; // a member with no address is dropped

    counters[kind] += 1;
    const memberName = String(rm.name || "").trim().slice(0, 40) || `${defaultName[kind]} ${counters[kind]}`;
    const member = {
      id: `${id}-${kind}-${counters[kind]}`,
      name: memberName,
      kind,
      emails,
    };
    if (PROFILE_BY_KIND[kind]) member.profileId = PROFILE_BY_KIND[kind];
    if (kind === "adult") member.role = "admin";
    members.push(member);
  }

  if (!members.length) return { ok: false, error: "Add at least one member with an email address." };

  return {
    ok: true,
    family: {
      id,
      name,
      progressMirror: input.progressMirror === true,
      driveReport: input.driveReport !== false, // default on for invited families
      members,
    },
  };
}

// A family's reward scheme, with every field defaulted so a partial override
// (a parent who set the per-lesson minutes but not the bonuses) can never
// produce `undefined` in the child's reward card.
export function rewardsFor(family, override) {
  const base = (family && family.rewards) || {};
  const src = override || {};
  const merged = {
    perLesson: { ...DEFAULT_REWARDS.perLesson, ...base.perLesson, ...src.perLesson },
    moduleBonus: { ...DEFAULT_REWARDS.moduleBonus, ...base.moduleBonus, ...src.moduleBonus },
  };
  // Amounts arrive from a form and from KV, so they are strings as often as
  // numbers; the reward card does arithmetic on them.
  merged.perLesson.amount = Number(merged.perLesson.amount) || 0;
  for (const tier of ["beginner", "intermediate", "advanced", "expert"]) {
    merged.moduleBonus[tier] = Number(merged.moduleBonus[tier]) || 0;
  }
  return merged;
}
