// Checks the Drive progress report: who it gets shared with, and that the
// generated document actually reflects the child's state.
//
// Run: node scripts/test-progress-doc.mjs

import { buildReportHtml } from "../js/progress-doc.js";
import { restoreSession } from "../js/auth.js";
import { loadMyFamily, forgetMyFamily, parentEmailsForEmail, isSuperAdmin, usesServerState } from "../js/my-family.js";

let passed = 0;
const failures = [];

function check(label, actual, expected) {
  if (actual === expected) passed++;
  else failures.push(`${label}\n    expected: ${expected}\n    actual:   ${actual}`);
}

// ---- sharing rules ----
// WHO receives a report is decided by the Worker (test-family-access.mjs checks
// it). Here: the app uses exactly that answer, and only for the account it was
// given for. All addresses are invented.
const ANSWERS = {
  "copil@example.com": { familyName: "Familia Test", members: [{ id: "c", name: "Copil", kind: "kid" }], superAdmin: false, serverState: false, reportTo: ["mama@example.com", "tata@example.com"] },
  "tata@example.com": { familyName: "Familia Test", members: [{ id: "t", name: "Tata", kind: "adult" }], superAdmin: true, serverState: true, reportTo: [] },
  "vechi@example.com": { familyName: "Familia Test", members: [{ id: "v", name: "Vechi", kind: "kid" }] },
};
const storage = new Map();
globalThis.localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: (k) => storage.delete(k) };
let signedIn = null;
let online = true;
globalThis.fetch = async () => {
  if (!online) throw new Error("offline");
  const answer = ANSWERS[signedIn];
  return new Response(JSON.stringify(answer || { error: "not_enrolled" }), { status: answer ? 200 : 403 });
};
// Signs an account in the way the app restores one.
function signInAs(email) {
  signedIn = email;
  storage.set("engleza-familie:session", JSON.stringify({ accessToken: "t", expiresAt: Date.now() + 1e6, email, name: email }));
  restoreSession();
}

check("nobody signed in: publishes nothing", parentEmailsForEmail("copil@example.com").length, 0);
signInAs("copil@example.com");
await loadMyFamily("copil@example.com");
check("child's report goes to both parents", parentEmailsForEmail("Copil@Example.com ").join(","), "mama@example.com,tata@example.com");
check("  not for another account", parentEmailsForEmail("altcopil@example.com").length, 0);
check("  not for an empty email", parentEmailsForEmail("").length, 0);
check("child is not super-admin", isSuperAdmin("copil@example.com"), false);
check("child's progress stays in Drive", usesServerState("copil@example.com"), false);

signInAs("tata@example.com");
await loadMyFamily("tata@example.com");
check("an ADULT publishes nothing", parentEmailsForEmail("tata@example.com").length, 0);
check("super-admin flag comes from the Worker", isSuperAdmin("tata@example.com"), true);
check("server-state flag comes from the Worker", usesServerState("tata@example.com"), true);
check("the previous account's answer is gone", parentEmailsForEmail("copil@example.com").length, 0);

// A short outage: the remembered family is used, but only for the same account.
// A fresh copy of the module stands in for a page reload.
online = false;
const reloaded = await import("../js/my-family.js?reload");
check("outage: the same account still gets in", (await reloaded.loadMyFamily("tata@example.com")).members.length, 1);
let refused = false;
try { await reloaded.loadMyFamily("copil@example.com"); } catch { refused = true; }
check("outage: another account gets an error, not that family", refused, true);
online = true;

signInAs("strain@example.com");
check("a stranger belongs to no family", (await loadMyFamily("strain@example.com")).members.length, 0);
check("  and nothing is kept on the device", storage.has("engleza-familie:my-family"), false);

// An older Worker must stop the app, not send progress to the wrong place.
signInAs("vechi@example.com");
let stopped = false;
try { await loadMyFamily("vechi@example.com"); } catch { stopped = true; }
check("an outdated Worker answer is refused", stopped, true);

signInAs("tata@example.com");
await loadMyFamily("tata@example.com");
forgetMyFamily();
check("sign-out forgets the family", storage.has("engleza-familie:my-family") || isSuperAdmin("tata@example.com"), false);

// ---- report content ----
const state = {
  gamification: {
    points: 340,
    currentStreak: 5,
    longestStreak: 12,
    totalActiveDays: 23,
    lastPracticeDate: "2026-07-21",
    practiceDays: ["2026-07-19", "2026-07-20", "2026-07-21"],
  },
  progress: {
    sessionsCompleted: 17,
    recurringCorrections: ["confuză he/she", "uită -s la persoana a III-a"],
  },
  srs: {
    beginner: {
      cat: { level: 5 }, dog: { level: 4 }, house: { level: 2 }, book: { level: 0 },
    },
  },
};

const html = buildReportHtml({ state, memberName: "Copil", profileId: "kids-primar" });

check("report names the child", html.includes("Progress — Copil"), true);
check("report shows the level", html.includes("Beginner"), true);
check("report shows total practice days", html.includes("<b>Practice days</b></td><td>23</td>"), true);
check("  and no streak a child could lose", /streak/i.test(html), false);
check("report shows points", html.includes("<td>340</td>"), true);
check("report shows lessons completed", html.includes("<td>17</td>"), true);
check("counts 4 words seen", html.includes("<td>4</td>"), true);
check("counts 2 words mastered (level >= 4)", html.includes("<td>2</td>"), true);
check("lists what to work on", html.includes("confuză he/she"), true);
check("shows practice days, newest first", html.indexOf("21.07.2026") < html.indexOf("19.07.2026"), true);
check("states data is not stored elsewhere", html.includes("not stored on any other server"), true);

// A child's own text must never be able to break the document structure.
const nasty = buildReportHtml({
  state: { progress: { recurringCorrections: ["<script>alert(1)</script>"] } },
  memberName: "<b>Rareș</b>",
  profileId: "kids-primar",
});
check("escapes HTML in the name", nasty.includes("&lt;b&gt;Rareș&lt;/b&gt;"), true);
check("escapes HTML in corrections", nasty.includes("&lt;script&gt;"), true);
check("  and injects no live script tag", nasty.includes("<script>"), false);

// Missing fields are normal for a brand-new account — must not throw.
try {
  const empty = buildReportHtml({ state: {}, memberName: "Nou", profileId: "kids-primar" });
  check("empty state still renders", empty.includes("Progress — Nou"), true);
  check("  and says nothing recorded yet", empty.includes("No days recorded yet"), true);
} catch (err) {
  failures.push(`empty state threw: ${err.message}`);
}

console.log(`\n${passed} passed, ${failures.length} failed\n`);
for (const failure of failures) console.log(`FAIL: ${failure}\n`);
process.exit(failures.length ? 1 : 0);
