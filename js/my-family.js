// The signed-in account's OWN family, as the Worker reports it (GET /me/family).
//
// No family is written in the public code: after sign-in the Worker looks the
// Google-verified email up in its own registry and answers with that account's
// family only. What is kept here decides what the app DRAWS. It is not a
// security boundary: the Worker re-checks every request.
//
// The last answer is kept on this device, so a refresh draws the picker at once
// and a short Worker outage does not lock the family out. It is tied to the
// account's email and removed on sign-out.

import { fetchMyFamily } from "./worker-client.js";
import { normEmail } from "./families.data.js";

const STORAGE_KEY = "engleza-familie:my-family";

let current = null; // { email, familyName, members, superAdmin, serverState, reportTo }

function fromWorker(email, data) {
  // An older Worker does not send `serverState`. Guessing would send a child's
  // progress to the wrong place, so stop here instead.
  if (!data || typeof data.serverState !== "boolean") {
    throw new Error("The server needs an update before this version of the app can work.");
  }
  return {
    email: normEmail(email),
    familyName: data.familyName || null,
    members: data.members || [],
    superAdmin: data.superAdmin === true,
    serverState: data.serverState,
    reportTo: data.reportTo || [],
  };
}

function readStored(email) {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return stored && stored.email === normEmail(email) ? stored : null;
  } catch {
    return null;
  }
}

function store(family) {
  try {
    // An account with no family is not remembered, so it gets in as soon as it
    // is added.
    if (family.members.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(family));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private mode: it is simply asked for again next time */
  }
}

const NO_FAMILY = { members: [], serverState: false };

async function refresh(email) {
  let answer;
  try {
    answer = await fetchMyFamily();
  } catch (err) {
    // A clear "not in any family" is an answer, not a failure.
    if (err.code !== "not_enrolled") throw err;
    answer = NO_FAMILY;
  }
  const family = fromWorker(email, answer);
  store(family);
  return family;
}

// Resolves to the account's family (`members` is empty when it is in none).
// Throws only when the Worker cannot be asked and nothing is remembered.
export async function loadMyFamily(email) {
  if (current && current.email === normEmail(email) && current.members.length) return current;

  const stored = readStored(email);
  if (stored) {
    current = stored;
    // Pick up changes (a new member, a switched-off report) in the background.
    refresh(email)
      .then((family) => {
        if (current && current.email === family.email && family.members.length) current = family;
      })
      .catch((err) => console.warn("Could not refresh the family; using the saved one:", err.message));
    return current;
  }

  current = await refresh(email);
  return current;
}

export function forgetMyFamily() {
  current = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing was stored */
  }
}

// Every answer below is for the account it was loaded for, never for another.
function familyOf(email) {
  return current && normEmail(email) && current.email === normEmail(email) ? current : null;
}

export function isSuperAdmin(email) {
  const family = familyOf(email);
  return !!family && family.superAdmin;
}

// True when this account's learning state lives on the Worker, not in its Drive.
export function usesServerState(email) {
  const family = familyOf(email);
  // Saving to the wrong place would look like lost progress.
  if (!family) throw new Error("Your family isn't loaded yet. Reopen the app and try again.");
  return family.serverState;
}

// Who a child's progress report is shared with: the adults of that child's own
// family. The Worker sends nobody for a grown-up's or a teen's account, or when
// the family has the report switched off.
export function parentEmailsForEmail(email) {
  const family = familyOf(email);
  return family ? family.reportTo : [];
}
