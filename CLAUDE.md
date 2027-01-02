# english4Me — project guide for Claude

A family English-learning **PWA** for the NetWorth ecosystem. Kids / teen /
adult profiles; the adult surface is "Business English" (role-play, writing,
phrasebank, scenarios). Invite-only.

## Shape of the app
- **Static site, no build step, zero runtime dependencies.** Plain ES modules
  loaded from `index.html`. Do not introduce a bundler or framework.
- Hosted on **GitHub Pages**, deployed automatically from `main` (the
  "pages build and deployment" workflow runs on every merge, ~40s).
- `package.json` / `node_modules` exist **only for dev/CI** (Playwright); they
  are never shipped. Keep the app itself dependency-free.

## Deploy (read before shipping)
- **Bump `CACHE_VERSION` in `sw.js` on every deploy** — the string is
  `english4me-vNN` (increment NN). The service worker is network-first with
  `cache: "reload"`, so a reload gets fresh content once Pages has deployed;
  the version also drives the in-app version indicator + "update available"
  toast (`js/pwa.js`). The login screen shows the live version (`.app-version`).
- The **Cloudflare Worker** is a SEPARATE project, NOT in this repo (gitignored
  elsewhere). Deploy it with `node scripts/build-worker-bundle.mjs` then paste
  `worker/dist/worker.bundle.js` into the Cloudflare dashboard
  (Compute → english4me → Edit code → Deploy). **Not** `wrangler deploy`.

## Security model
- Auth is Google OAuth (GIS implicit flow, `js/auth.js`); the access token is
  cached in localStorage and sent as a Bearer to the Worker.
- The **Worker is the security boundary**: it derives identity from the token
  and re-checks the family allowlist + super-admin on every request.
- **No real name or email address in this repo**: it is public and served as the
  site. The owner's household and the super-admins live in the Worker's
  `families.home.js` (not here), invited families in KV. After sign-in the app
  gets the account's own family from `GET /me/family` (`js/my-family.js`).
  Tests use invented `@example.com` addresses.
- User data lives in each user's **Google Drive** (appDataFolder), except the
  owner's "blaga" family, whose state lives in the Worker's KV (their kids use
  Family Link accounts that can't grant the Drive scope).
- **XSS discipline:** render any dynamic/user/cross-user text with
  `textContent`; reserve `innerHTML` for static strings, `iconSvg(...)`, and
  values passed through `escapeHtml(...)`. Chat messages, member names and
  child data already use `textContent` — keep it that way.

## Brand (five netWORTH ecosystem colours, bone-led since 27.12.2026)
- **Light is the default theme** (a theme already chosen on a device is kept).
  **Bone white `#EDEBE6`** is the canvas of every light screen, about 60% or more
  of what you see: headers, bars and big containers use it too (`--panel`).
  Cards and fields are a lighter bone `#F8F7F4`, soft fills are neutral `#E2E1DD`.
- **Midnight `#10151C`** = text and the selected outline on light, text on the blue, the
  one dark card ("Today's practice") and the dark theme canvas. **Navy `#14213D`** = only the
  logo on light; on dark, that card. No large blue or navy areas on light.
- **Impact blue `#7CC8EA`** = THE action colour (primary buttons, progress);
  **grey blue `#8492A8`** = english4Me's own shade: borders.
- Impact blue is never TEXT on bone (no contrast): use `--primary-text` for accent
  text and icons, `--on-primary` for text on the blue. No orange, no violet.
  Green / red only signal a right / wrong answer.
- Tokens live on `:root` in `css/style.css` (semantic `--primary` etc.). Dark mode under `:root[data-theme="dark"]`. Keep token NAMES
  stable. Profile scoping via `body[data-usertype="adult"|"teen"|"child"]`.
- Fonts: **Plus Jakarta Sans** (display/wordmark/buttons), **Inter** (body),
  JetBrains Mono (small mono labels).
- Logo assets in `assets/brand/` (mark, logo, logo-white, app-icon, favicon,
  PWA PNG icons). Wordmark is always **english4Me** (lowercase e, bold `4` in
  impact blue, bold `Me` in navy) — never "English4ME".
- Mascots (Bobo/Fizz/Sushi) are kept as illustrations for kids/teen.

## Language
- The whole **UI is English** (`js/i18n.js` is the single source; `lang="en"`).
- Romanian is kept ONLY as learning aids: the optional RO translation of each
  "Did you know?" fact (`js/didyouknow.data.js`), the RO translation of each
  taught word (`js/lessons-client.js`), and the false-friends grammar lesson
  (`js/grammar-extra.js`). Don't translate those to English.

## Tests / CI
- `npm run check` → `node --check` every JS file + `sw.js`.
- `npm run check:content` → lesson content check (`scripts/validate-content.mjs`):
  structure, duplicates, British spelling, English labels, commas after fronted
  clauses, Romanian diacritics. Known issues sit in `scripts/content-baseline.json`;
  only NEW errors fail CI. Fixing content? Re-run with `-- --update-baseline` so
  the list shrinks; never add to it by hand. Authoring rules (one defensible
  answer per item, level per tier, RO-learner errors) are in the global skill
  `english4me-lesson-author`.
- `npx playwright test` runs `tests/` (hermetic: external Google origins are
  stubbed; a seeded localStorage session and a stubbed Worker answer restore the picker).
  Locally set `PW_CHROMIUM=/opt/pw-browsers/chromium-1194/chrome-linux/chrome`.
- GitHub Actions (`.github/workflows/ci.yml`) runs both on every PR + push to
  main. **Run the smoke test and `node --check` before pushing** — never push
  red CI.

## Conventions
- No invented/illustrative numbers on public-facing content.
- Ask (diagnose → propose → wait) before visual or working-code changes the
  user hasn't clearly asked for.
- `elHidden(id, hidden)` is the null-safe show/hide helper in `js/chat.js`
  (guards against stale-cache HTML/JS mismatches).
- Adult toolkit: exactly one tool panel open at a time (`setActivePanel`); on
  phones a panel is its own full view, not a pop-up over the chat.
- Big content modules are lazy-loaded where they gate a rarely-used feature
  (see the `import()` of `didyouknow.data.js` in `js/lessons.js`). A regression
  test guards that the fact bank isn't fetched at boot.
