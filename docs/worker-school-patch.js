// Worker patch for the school year (app v100). The live Worker is edited in the
// Cloudflare dashboard, so this is the exact code to add there.
//
// 1. Paste the block below near the other helpers (it uses jsonResponse,
//    lookupEmail, adultManagingChild and env.USAGE_KV, which the Worker has).
// 2. Add the three routes next to "/admin/reset" in the request router:
//
//    if (url.pathname === "/me/school" && request.method === "GET") return handleMySchool(url, env, callerEmail);
//    if (url.pathname === "/admin/school" && request.method === "GET") return handleAdminSchoolGet(url, env, callerEmail);
//    if (url.pathname === "/admin/school" && request.method === "POST") return handleAdminSchoolSet(request, env, callerEmail);
//
// 3. In PROFILE_PROMPTS add:  "kids-school": SYSTEM_PROMPT_KIDS_PRIMAR,
//    so chat works from the school-year module.

const SCHOOL_KV_TTL_SECONDS = 400 * 24 * 60 * 60;
const SCHOOL_GRADES = ["cp", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

function schoolKvKey(familyId, memberId) {
  return `school:${familyId}:${memberId}`;
}

async function getSchool(env, familyId, memberId) {
  const raw = await env.USAGE_KV.get(schoolKvKey(familyId, memberId));
  if (!raw) return null;
  try {
    const rec = JSON.parse(raw);
    return rec && rec.grade ? rec : null;
  } catch {
    return null;
  }
}

async function setSchool(env, familyId, memberId, { grade, startDate }) {
  if (grade === null) {
    await env.USAGE_KV.delete(schoolKvKey(familyId, memberId));
    return null;
  }
  const rec = { grade: String(grade), startDate: String(startDate), updatedAt: new Date().toISOString() };
  await env.USAGE_KV.put(schoolKvKey(familyId, memberId), JSON.stringify(rec), {
    expirationTtl: SCHOOL_KV_TTL_SECONDS,
  });
  return rec;
}

function validSchoolInput(body) {
  if (body.grade === null) return true;
  if (!SCHOOL_GRADES.includes(String(body.grade))) return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(String(body.startDate || ""));
}

// The caller's own setting, or (?memberId=) a member of the caller's family:
// an adult may ask for any member, anyone else only for themself.
async function handleMySchool(url, env, callerEmail) {
  const found = await lookupEmail(env, callerEmail);
  if (!found) return jsonResponse({ school: null }, env);
  const memberId = url.searchParams.get("memberId") || found.member.id;
  const allowed =
    memberId === found.member.id ||
    (found.member.kind === "adult" && (found.family.members || []).some((m) => m.id === memberId));
  if (!allowed) return jsonResponse({ school: null }, env);
  return jsonResponse({ school: await getSchool(env, found.family.id, memberId) }, env);
}

async function handleAdminSchoolGet(url, env, callerEmail) {
  const childEmail = url.searchParams.get("childEmail");
  if (!childEmail) return jsonResponse({ error: "Missing childEmail" }, env, 400);
  const target = await adultManagingChild(env, callerEmail, childEmail);
  if (!target) return jsonResponse({ error: "forbidden" }, env, 403);
  return jsonResponse({ school: await getSchool(env, target.family.id, target.member.id) }, env);
}

// Body: { childEmail, grade: "cp".."12" | null, startDate: "YYYY-MM-DD" }
async function handleAdminSchoolSet(request, env, callerEmail) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, env, 400);
  }
  if (!body.childEmail || !validSchoolInput(body)) {
    return jsonResponse({ error: "Invalid childEmail, grade or startDate" }, env, 400);
  }
  const target = await adultManagingChild(env, callerEmail, body.childEmail);
  if (!target) return jsonResponse({ error: "forbidden" }, env, 403);
  const school = await setSchool(env, target.family.id, target.member.id, body);
  return jsonResponse({ ok: true, school }, env);
}
