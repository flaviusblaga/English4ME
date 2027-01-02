// Exercises the Worker's access rules directly. These are the checks standing
// between one family and another family's children, so they get asserted
// rather than eyeballed. The access functions are async now (they consult KV),
// so this drives them with an in-memory KV and adds the extra households via
// the same admin path the real app uses.
//
// The Worker source is not in this (public) repo. The test looks for it in
// ./worker, then in ../engleza-familie/worker, or wherever WORKER_DIR points,
// and runs it against THIS repo's js/families.data.js.
//
// Every person and address below is invented. The real household lives only in
// the Worker's families.home.js, which this test replaces and never reads.
//
// Run: node scripts/test-family-access.mjs

import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const candidates = process.env.WORKER_DIR
  ? [resolve(process.env.WORKER_DIR)]
  : [join(ROOT, "worker"), join(ROOT, "..", "engleza-familie", "worker")];
const workerDir = candidates.find((dir) => existsSync(join(dir, "src", "families.js")));
if (!workerDir) {
  console.error(`NOT RUN: Worker source not found in:\n  ${candidates.join("\n  ")}\nSet WORKER_DIR to the folder that contains src/families.js.`);
  process.exit(2);
}

// families.js imports ../../js/families.data.js, so rebuild that layout in a
// temporary folder.
const sandbox = mkdtempSync(join(tmpdir(), "e4me-access-"));
process.on("exit", () => rmSync(sandbox, { recursive: true, force: true }));
writeFileSync(join(sandbox, "package.json"), '{"type":"module"}');
cpSync(join(workerDir, "src"), join(sandbox, "worker", "src"), { recursive: true });
cpSync(join(ROOT, "js", "families.data.js"), join(sandbox, "js", "families.data.js"));
writeFileSync(join(sandbox, "worker", "src", "families.home.js"), `
import { normEmail } from "../../js/families.data.js";
export const FAMILIES = [{
  id: "blaga", name: "Familia Test", progressMirror: true, driveReport: true,
  members: [
    { id: "tata", name: "Tata", emoji: "T", kind: "adult", profileId: "business-conversational", emails: ["acasa.tata@example.com"] },
    { id: "mama", name: "Mama", emoji: "M", kind: "adult", profileId: "business-conversational", emails: ["acasa.mama@example.com"] },
    { id: "copil1", name: "Copil 1", emoji: "1", kind: "kid", emails: ["acasa.copil1@example.com", "acasa.copil1.tableta@example.com"] },
    { id: "copil2", name: "Copil 2", emoji: "2", kind: "kid", emails: ["acasa.copil2@example.com"] },
    { id: "adolescent", name: "Adolescent", emoji: "A", kind: "teen", profileId: "teen", emails: ["acasa.adolescent@example.com"] },
  ],
}];
export function isSuperAdmin(email) {
  return ["acasa.tata@example.com", "acasa.mama@example.com"].includes(normEmail(email));
}
`);
const load = (file) => import(pathToFileURL(join(sandbox, "worker", "src", file)).href);

const {
  isKnownEmail,
  lookupEmail,
  canReadProgressOf,
  progressMirrorEnabledFor,
  isSuperAdmin,
  upsertFamily,
} = await load("families.js");
const { verifyCaller, AuthError } = await load("auth.js");

let passed = 0;
const failures = [];

function check(label, actual, expected) {
  if (actual === expected) passed++;
  else failures.push(`${label}\n    expected: ${expected}\n    actual:   ${actual}`);
}

// In-memory KV so the admin-added families are real.
const store = {};
const env = { USAGE_KV: { get: async (k) => store[k] || null, put: async (k, v) => { store[k] = v; } } };

// A second household (mirror on) and a third (mirror off) — added the same way
// the admin menu adds them, so cross-family rules are tested against KV data.
await upsertFamily(env, {
  name: "Familia Popescu", progressMirror: true,
  members: [{ kind: "adult", emails: ["invitat.tata@example.com"] }, { kind: "kid", emails: ["invitat.copil1@example.com"] }],
});
await upsertFamily(env, {
  name: "Familia Ionescu", progressMirror: false,
  members: [{ kind: "adult", emails: ["invitat.ionescu@example.com"] }, { kind: "kid", emails: ["invitat.ionescu-copil@example.com"] }],
});

// ---- enrolment (static + KV) ----
check("known adult is enrolled", await isKnownEmail(env, "acasa.tata@example.com"), true);
check("known kid is enrolled", await isKnownEmail(env, "acasa.copil1@example.com"), true);
check("KV-added adult is enrolled", await isKnownEmail(env, "invitat.tata@example.com"), true);
check("stranger is NOT enrolled", await isKnownEmail(env, "invitat.random@example.com"), false);
check("empty email is NOT enrolled", await isKnownEmail(env, ""), false);
check("null email is NOT enrolled", await isKnownEmail(env, null), false);
check("lookup is case/space insensitive", !!(await lookupEmail(env, "  acasa.tata@example.com ")), true);

// ---- the core isolation guarantee ----
check("parent reads own child", await canReadProgressOf(env, "acasa.tata@example.com", "acasa.copil1@example.com"), true);
check("other parent in same family reads child", await canReadProgressOf(env, "acasa.mama@example.com", "acasa.copil2.tableta@example.com"), true);
check("OTHER family's parent CANNOT read the home family's child", await canReadProgressOf(env, "invitat.tata@example.com", "acasa.copil1@example.com"), false);
check("another family's parent CANNOT read a third family's child", await canReadProgressOf(env, "invitat.ionescu@example.com", "invitat.copil1@example.com"), false);
check("another family's kid CANNOT read the home family's child", await canReadProgressOf(env, "invitat.copil1@example.com", "acasa.copil1@example.com"), false);
check("KV parent reads own KV child (mirror on)", await canReadProgressOf(env, "invitat.tata@example.com", "invitat.copil1@example.com"), true);
check("stranger CANNOT read anything", await canReadProgressOf(env, "invitat.random@example.com", "acasa.copil1@example.com"), false);
check("parent CANNOT read a stranger's record", await canReadProgressOf(env, "invitat.tata@example.com", "invitat.random@example.com"), false);

// ---- kids are not admins of each other ----
check("kid CANNOT read sibling", await canReadProgressOf(env, "acasa.copil1@example.com", "acasa.copil2.tableta@example.com"), false);
check("kid CAN read self", await canReadProgressOf(env, "acasa.copil1@example.com", "acasa.copil1@example.com"), true);
check("kid CANNOT read a parent", await canReadProgressOf(env, "acasa.copil1@example.com", "acasa.tata@example.com"), false);

// ---- opting out of the mirror ----
check("mirror-off family: parent cannot read child", await canReadProgressOf(env, "invitat.ionescu@example.com", "invitat.ionescu-copil@example.com"), false);
check("mirror-off family: nothing is stored", await progressMirrorEnabledFor(env, "invitat.ionescu-copil@example.com"), false);
check("mirror-on family: storage allowed", await progressMirrorEnabledFor(env, "acasa.copil1@example.com"), true);
check("stranger: nothing is stored", await progressMirrorEnabledFor(env, "invitat.random@example.com"), false);

// ---- super-admin gate ----
check("first home parent is super-admin", isSuperAdmin("acasa.tata@example.com"), true);
check("second home parent is super-admin", isSuperAdmin("acasa.mama@example.com"), true);
check("a KV parent is NOT super-admin", isSuperAdmin("invitat.tata@example.com"), false);
check("a stranger is NOT super-admin", isSuperAdmin("invitat.random@example.com"), false);
// Deliberate: the Control Panel shows super-admins every family.
check("super-admin CAN read another family's child", await canReadProgressOf(env, "acasa.tata@example.com", "invitat.copil1@example.com"), true);

// ---- token handling ----
const noHeader = new Request("https://example.com/chat");
const badScheme = new Request("https://example.com/chat", { headers: { authorization: "Basic abc" } });

async function expectAuthError(label, request) {
  try {
    await verifyCaller(request);
    failures.push(`${label}\n    expected: AuthError\n    actual:   resolved`);
  } catch (err) {
    check(label, err instanceof AuthError, true);
  }
}

await expectAuthError("request with no Authorization header is rejected", noHeader);
await expectAuthError("non-Bearer Authorization is rejected", badScheme);

// ---- GET /me/family: what the browser learns about the signed-in account ----
// The whole Worker answers, with Google's token check played by a stand-in: the
// token IS the address.
const worker = (await load("index.js")).default;
const clientId = /GOOGLE_CLIENT_ID:\s*"([^"]+)"/.exec(readFileSync(join(ROOT, "js", "config.js"), "utf8"))[1];
globalThis.fetch = async (url) => {
  const email = new URL(url).searchParams.get("access_token");
  return new Response(JSON.stringify({ aud: clientId, email, email_verified: "true", expires_in: "3600" }));
};
async function myFamily(email) {
  const response = await worker.fetch(
    new Request("https://example.com/me/family", { headers: { authorization: `Bearer ${email}` } }),
    { ...env, ALLOWED_ORIGIN: "https://example.com" }
  );
  return { status: response.status, ...(await response.json()) };
}
const names = (family) => family.members.map((m) => m.name).join(",");

const homeParent = await myFamily("acasa.tata@example.com");
check("home parent sees the whole family", homeParent.members.length, 5);
check("  is told they are super-admin", homeParent.superAdmin, true);
check("  keeps progress on the server", homeParent.serverState, true);
check("  publishes no report of their own", homeParent.reportTo.length, 0);

const homeKid = await myFamily("acasa.copil1.tableta@example.com");
check("home child sees only their own tile", names(homeKid), "Copil 1");
check("  is not super-admin", homeKid.superAdmin, false);
check("  keeps progress on the server", homeKid.serverState, true);
check("  report goes to both own parents", homeKid.reportTo.join(","), "acasa.tata@example.com,acasa.mama@example.com");

const homeTeen = await myFamily("acasa.adolescent@example.com");
check("teen sees only their own tile", names(homeTeen), "Adolescent");
check("  publishes no report", homeTeen.reportTo.length, 0);

const invitedParent = await myFamily("invitat.tata@example.com");
check("invited parent sees their own family", invitedParent.members.length, 2);
check("  and only their own addresses", invitedParent.members.flatMap((m) => m.emails).join(","), "invitat.tata@example.com,invitat.copil1@example.com");
check("  is not super-admin", invitedParent.superAdmin, false);
check("  keeps progress in their own Drive", invitedParent.serverState, false);

const invitedKid = await myFamily("invitat.copil1@example.com");
check("invited child sees only their own tile", invitedKid.members.length, 1);
check("  report goes to their own parent only", invitedKid.reportTo.join(","), "invitat.tata@example.com");

await upsertFamily(env, {
  name: "Familia Vasilescu", driveReport: false,
  members: [{ kind: "adult", emails: ["vasilescu@example.com"] }, { kind: "kid", emails: ["vasilescu-copil@example.com"] }],
});
check("report switched off: no recipients", (await myFamily("vasilescu-copil@example.com")).reportTo.length, 0);

const stranger = await myFamily("strain@example.com");
check("a stranger is refused", stranger.status, 403);
check("  as not enrolled", stranger.error, "not_enrolled");
check("  and learns no names or addresses", "members" in stranger, false);

// ---- report ----
console.log(`\n${passed} passed, ${failures.length} failed\n`);
for (const failure of failures) console.log(`FAIL: ${failure}\n`);
process.exit(failures.length ? 1 : 0);
