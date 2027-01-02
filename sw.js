// Service worker — its ONLY jobs are (a) to make the app installable on
// phones (Chrome/Android require a registered SW with a fetch handler) and
// (b) to let the installed app still open its shell when the phone is
// briefly offline.
//
// Deliberately NETWORK-FIRST for our own files. This app always runs online
// (Google sign-in, the Cloudflare Worker, Google Drive all need the network),
// and — more importantly — the whole update workflow is "drag-and-drop the
// new files onto GitHub". A cache-first worker would keep serving yesterday's
// HTML/JS after an upload, which is exactly the kind of stale-cache pain this
// project has hit before. Network-first means a fresh upload always wins the
// moment the phone is online; the cache is only a last-resort offline shell.
//
// Bump CACHE_VERSION whenever you want installed apps to drop their old
// offline copy on next launch.
// v4: bypass the browser HTTP cache on fetch (see below) so a fresh upload
// takes effect on the next load instead of up to 10 minutes later. Bumping this
// also drops every stale entry from earlier versions on activate.
// v6: Lucide UI icons — new js/icons.js module + emoji→SVG swaps across the app.
// v7: i18n — new js/i18n.js (all UI copy in Romanian) + stats screen + home redesign.
// v8: fix daily "chat about it" crash + lock daily practice once done for the day.
// v9: gutter on .card-wide screens (profile + level picker) so text isn't flush-left.
// v10: fix grammar tiers (Storytime/Mastery Cup/Teen) — 3 of 4 exercise types
//      crashed on render because their stem-line map was missing those keys.
// v11: resume a half-finished lesson (stored queue + position, per lesson).
// v12: actually persist that resume point to Drive per answer + on every leave
//      (re-entering a level re-fetches state, so memory-only wasn't enough).
// v13: admin lesson-reset (per module / category / lesson), applied on the
//      child's device via a server-queued request. New js modules touched.
// v14: parent/reading body bottom padding was clobbered → content hid behind
//      the fixed bottom nav. Restore the nav clearance.
// v15: UI redesign phase 2/3 — new design-system tokens (teal/amber/slate,
//      Poppins, subtle shadows) matching the mockup. Visual only.
// v16: UI redesign phase 4 — login screen rebuilt to the mockup layout.
// v17: login wired for supplied assets (logo-e4me.svg, login-hero.png) with
//      graceful fallback to the wordmark + sticker row; subtle fade-in.
// v18: login illustrated backdrop (sky/hills/leaves SVG scene) + grass under
//      the current stickers, so it's not a bare white screen.
// v19: make the login scene clearly visible (blue sky, clouds, 3 green hills).
// v20: login subtitle lists all mascots on one row (Bobo…Otto), scaled to fit.
// v21: new E4ME logo/favicon (colourful book mark) + login logo above wordmark;
//      subtitle "Bobo, Fizz, Sushi & friends"; new friend stickers added.
// v22: cache-bust favicon links (?v=2) + Spike/Rex/Otto as selectable avatars.
// v23: dashboard — "your progress" stat tiles on the home screen (real data).
// v24: dashboard — personal greeting header on the home screen.
// v25: dashboard redesign — "continue where you left off" hero card (child's
//      chosen mascot + real resume point), recent-achievements row, "your
//      lessons" heading, and the login illustrated backdrop on the kid lesson
//      screen. New DOM ids: lesson-continue-card, lesson-achievements,
//      lesson-list-heading; session now carries the member's avatar.
// v26: same login backdrop on the rest of the kid-facing screens — profile
//      picker, level picker, chat, reading and parent view — so the whole app
//      shares one scene (veiled for readability on the text-heavy ones).
// v27: premium pass on the stats screen (unified white card chrome, bolder
//      headings, per-module progress bars, brighter earned badges) and the quiz
//      screen (gradient progress bar, card-style option buttons with hover, a
//      white speech card for the mascot's question).
// v28: premium pass on the last screens — lesson-complete (stars + score on one
//      white celebration card, unified summary/reward chrome), chat (softer
//      assistant bubble) and reading (the story now on a proper premium page).
// v29: lessons menu is now a collapsible accordion — each category is a card
//      header (emoji, name, progress) that opens to a tidy list of its lessons
//      (stars if done, a play chip if not); the current category starts open.
//      New icons: chevron-down, play. Replaces the zig-zag trail.
// v30: one premium teal look for everyone — the level-placement test now sits on
//      the illustrated backdrop with a white question card; the teen theme drops
//      its purple palette for the shared teal (scene included); the adult zone
//      turns from a dark dashboard into the same light teal premium (header +
//      usage card). Kids unchanged.
// v31: separate the parent's LEARNING zone from the admin CONTROL PANEL. New
//      #screen-control-panel (super-admin only) gathers billing/usage, family
//      management and children's progress; the usage card moved here off the
//      learning header, so the parent's own learning stays clutter-free. The
//      super-admin picker entry ("Panou de control") opens it; the family modal
//      is now a top-level overlay.
// v32: Control Panel → "Progres copii" is now cross-family for the super-admin —
//      the child dropdowns list EVERY family's children (static + KV, grouped by
//      family). Needs the Worker redeploy: canReadProgressOf / adultManagingChild
//      now allow a super-admin to read/reset any family's child.
// v33: a 50-question lesson is now delivered in five parts of 10 — a checkpoint
//      screen after every 10 questions lets the child push on or stop and resume
//      exactly there. One lesson / one reward still (economy unchanged); daily
//      practice is exempt. New #lesson-checkpoint-view.
// v34: opening a level no longer fails silently — loadSession is wrapped so a
//      Drive/network error shows a clear message (with a "grant Drive & sign in
//      again" hint) instead of a dead tap. Diagnoses the "lessons won't open"
//      report.
// v35: the owner's OWN family stores progress on the Worker (KV) instead of
//      Google Drive, so its children on Google Family Link accounts (which
//      Google blocks from the Drive scope) can finally use the app. Every other
//      family keeps their data in their own Drive, unchanged. Needs the Worker
//      redeploy (new /state routes). New worker/src/state-store.js.
// v36: the mascot picker chips are now vertical (face on top, name underneath)
//      and share one row instead of wrapping on narrow phones; the stats screen's
//      "lessons per module" rows became emoji-tile mini-cards with a visible
//      progress bar. Visual only.
// v37: the illustrated backdrop was too heavily veiled to notice — lightened the
//      veil on the kid/teen lesson, stats, parent, chat and reading screens so
//      the sky and hills actually show behind the white cards.
// v38: stats "lessons per module" redesigned from a flat divider list into a
//      stack of premium mini-cards (teal emoji tile, name, count, rounded
//      progress bar) — same visual language as the lesson accordion.
// v39: stats "My rewards" card redesigned — a prominent progress bar with a
//      percent, then the reward terms (screen-time per lesson + end-of-module
//      bonus) as teal icon-tile rows; the earned bonus turns green.
// v47: adult chat gains a "Writing" mode (Role-play / Writing segmented toggle
//      in the header) — a stateless Business English editor that polishes a
//      pasted draft and returns notes, separate from role-play history. No
//      Worker change. New chat.js handleWritingSend + index.html/CSS toggle.
// v48: adult chat gains a "Debrief" button — a stateless coaching review of the
//      current role-play transcript (strengths / top fixes / try-next). Same
//      no-Worker, nothing-persisted pattern as writing mode.
// v49: adult chat gains a "Phrases" button — a curated Business English
//      phrasebank (collapsible groups, copy-to-clipboard). Static content in
//      js/phrasebank.data.js; no Worker, no cost.
// v50: adult chat gains a "Progress" panel — a professional progress view
//      (practice turns, scenarios practised X/Y, days practised, month usage,
//      scenario-coverage checklist). Real counters only; new progress fields
//      scenariosPracticed/activeDays tracked per role-play turn. No Worker.
// v51: desktop responsive pass for the adult Business surface — on wide screens
//      #screen-chat becomes a two-column layout (chat + persistent toolkit rail
//      with Phrasebank/Progress/Documents always open). Pure CSS + an aside
//      wrapper that is display:contents on phones/tablets, so mobile and the
//      kids/teen screens are unchanged.
// v52: gentle daily-activity for kids/teen — the headline "streak" now shows
//      cumulative days practised (totalActiveDays, never resets) instead of the
//      breakable days-in-a-row count. No reminders, no streak loss. Week strip
//      kept as a friendly "X of the last 7 days". Header flames, home tile,
//      stats card, parent view and the progress export all reworded to match.
// v53: dark-mode fix — the kid/teen lesson, chat, reading and parent screens
//      kept their light illustrated-scene veil in dark mode, so near-white text
//      painted on them (notably the lesson question stem) was invisible. Add the
//      dark scrim those screens were missing, matching the login/picker screens.
// v54: adult menu tidy-up — the Business header is regrouped into clear sections
//      (Practice · Documents · Progress · Settings). New "Documents" button
//      promotes the docs manager; the redundant "View child's progress" is
//      dropped (it's already the "Părinte" bottom tab) and the kid "Levels"
//      exit is relabelled "Profiles". Scoped to adult; kids/teen unchanged.
// v55: expanded Business scenario library — the Practice picker now lists the
//      full set grouped in 6 categories (Networking & intros, Meetings &
//      leadership, Negotiation, Pitch & presentation, Hiring & interviews,
//      Difficult conversations). Client list only; the new ids need matching
//      Worker prompts (docs/worker-scenarios-pack.md) to role-play in character.
// v56: adult coaching refinements — Debrief is now a scorecard (Fluency /
//      Professionalism / Vocabulary out of 5 + 3 better phrasings + one focus),
//      and the Progress panel gains a self-assessed CEFR level, "sessions this
//      week", and a competency snapshot (scenario coverage by professional area).
// v57: mobile adult menu — the four tool controls (Phrases / Progress /
//      Documents / Debrief) collapse behind one "Tools" drop-down on phones, so
//      the header stays minimal (Practice + Tools). Desktop unchanged (rail).
// v58: Phrasebank rewritten for a mid-level manager (the Peers audience) —
//      aligning, influencing, pushing back, managing up, delegating, negotiating
//      — replacing the generic textbook phrases. 11 groups, senior-grade.
// v59: adult toolkit audit/reconfigure — exactly ONE tool panel open at a time
//      (setActivePanel): desktop rail shows the active panel with the header
//      Phrases/Progress/Documents acting as tabs; phones open it as an overlay
//      with a ✕ close. Fixes overlapping/stuck panels. Scenario <select> wired
//      once (no stacked handlers). All adult show/hide is null-safe (elHidden)
//      so a stale cached HTML can no longer crash the app.
// v60: mobile adult tool panels open as a clean bottom-sheet overlay (dimmed
//      backdrop + ✕) instead of an inline block that fought the chat for space.
// v61: adult Business value pass — Phrasebank is now a coaching resource (each
//      phrase shows its situation + register + Hear/Copy/Use-in-chat); the chat
//      opens with a friendly welcome/empty-state (what you can do + quick-start
//      scenario chips); and the documents panel no longer force-shows itself
//      alongside another tool (setActivePanel owns one-panel-at-a-time).
// v62: review fixes on the value pass — the chat welcome sets the member's name
//      as text (never HTML); Debrief guards against a double-run from the header
//      button and the mobile Tools menu at once.
// v88: live animated Bobo (js/mascot.js + assets/mascot/bobo-*.webp) stands in
//      for Bobo's portrait in kids' lessons: wave/think when he asks,
//      happy/oops when he reacts, a victory dance on the completion screen.
// v89: Fizz and Sushi get animated poses too (assets/mascot/<name>-*.webp, plus
//      Maki/Otto/Rex/Spike for the demo page), and the "My teacher today" /
//      "Talk to" chips show each character's whole body instead of a face.
// v90: Maki, Otto, Rex and Spike join the lesson teachers (two rows of
//      chips; "All" rotates through all seven). Free chat keeps its three.
// v91: white text on every teal primary button (it was #111 left over from the
//      orange palette — unreadable on #0D2629), and light text on the dark-mode
//      teal chips (active teacher chip, badges, icon tiles).
// v92: the kids' section header is now an animated stage with all seven
//      Socatei (js/app.js kidsMascotRow) instead of four static stickers.
// v93: the lesson teacher's animated figure follows the chosen character (it
//      kept the first one, usually Bobo); TTS no longer mentions ElevenLabs and
//      accepts Google's JSON audio ({audioContent}) as well as raw audio, and
//      logs "[tts] …" in the console whenever it falls back to the device voice.
// v94: Maki, Otto, Rex and Spike ask the Worker for their own voices
//      (maki/otto/rex/spike); until it knows them, the nearest existing voice.
// v95: redesign "premium editorial, calm" (css/redesign.css, loaded after
//      style.css): pill buttons, 20px cards, one apricot accent, mascots always
//      whole; desktop layouts (>=900px) for kids menu, pickers, parent, admin.
// v96: lesson content fixes from the teacher audit: English menu labels,
//      British spelling and words, Romanian translations, commas after fronted
//      clauses, one correct answer per item (kids sentences, grammar), repeats.
// v97: Teen gets its own content: 30 exam-focused themes (js/grammar-teen.js,
//      lazy-loaded) in 10 lessons, and 6 teen reading passages. Old Teen
//      progress moves to legacyCompleted through the usual migration.
// v98: seven more Teen lessons (21 themes): past narrative, modals,
//      verb patterns, exam writing, phrasal verbs and idioms, health/sport/
//      travel, more Romanian traps. Teen is now 17 lessons like the others.
// v99: pacing. At most 2 new lessons a day, a lesson counts as done only at
//      80% (40/50), and passed lessons come back for review after 3, 7 and
//      30 days (then "mastered"). Old completions are kept and get a review.
// v100: school year. A parent sets a child's school grade and start date; the
//      child then follows that year, one unit a week counted from the start
//      date (any year, no fixed calendar), and the level modules are hidden
//      for them. First content: Grade 3, units 1-6. Wrong options never show
//      the same picture twice. Needs the Worker's /me/school and /admin/school.
// v101: Grade 3 units 7-12 (clothes, colours, weather clothes, the shop,
//      prices, review 2).
// v102: Grade 5 school year, units 1-6 (to be, possessives and dates, have
//      got and describing people, present simple, 3rd person and frequency,
//      review 1). Parents can now choose Grade 5.
// v103: Preparatory year (clasa pregatitoare) complete, 36 units. A grade
//      is offered to parents only once all 36 units exist, so grades 3 and 5
//      are hidden until finished. scripts/add-units.py writes units.
// v104: Grade 1 (clasa I) complete, 36 units, offered to parents.
// v105: Grade 2 (clasa a II-a) complete, 36 units, offered to parents.
// v106: Grade 3 (clasa a III-a) complete, units 13-36 added, offered to parents.
// v107: Grade 4 (clasa a IV-a) complete, 36 units, offered to parents.
// v108: Grade 5 (clasa a V-a) complete, units 7-36 added, offered to parents.
// v109: Grade 6 (clasa a VI-a) complete, 36 units, offered to parents.
// v110: Grade 7 (clasa a VII-a) complete, 36 units, offered to parents.
// v111: Grade 8 (clasa a VIII-a) complete, 36 units, offered to parents.
// v112: Grade 9 (clasa a IX-a) complete, 36 units, offered to parents.
// v113: Grade 10 (clasa a X-a) complete, 36 units, offered to parents.
// v114: Grade 11 (clasa a XI-a) complete, 36 units, offered to parents.
// v115: Grade 12 (clasa a XII-a) complete, 36 units, offered to parents. Every grade, cp to XII, is now complete.
// v116: kids and teens enter through the school year: they say their grade, take a short
// English test built from the school units, and start in that grade or a lower one (never higher).
// The earlier modules stay below as extra practice.
// v117: contrast fixes found by a full light/dark scan: the EN = RO line under an answer,
// the mascot's name, a parent stat and the reading story titles were near-black on the
// dark theme; the streak chip and two labels were too faint on light.
// v118: the "All" choice is gone from both teacher pickers (lessons and chat); the child
// picks one teacher, and an old "All" choice becomes Bobo.
// v119: chat lets a child pick any of the seven teachers (Maki, Otto, Rex and Spike join
// Bobo, Fizz and Sushi), each with their own voice. The Worker adds the guest to the cast.
// v121: terms of use page (terms.html), linked from login and the privacy page; the design
// preview pages are removed from the public site.
// v122: adult role-play — the practice partner opens the scene; the scenario brief stays
// pinned with Hear/Use on its phrases; a failed message is taken back out of the history
// and returned to the box; switching scenario asks first; the chosen CEFR level reaches
// the AI; documents are offered only for a scenario; adult wording for the monthly limit.
// v123: adult Debrief scores (fluency, professionalism, vocabulary) and the focus point are
// saved to the member's Drive state; Progress shows them over time; the AI gets the last
// three as notes and the next Debrief says whether the last focus improved.
// v124: adult screens simplified — a home screen with three choices (Practise a
// conversation, Improve a text, My progress) plus Continue and Free conversation; the
// scenarios as cards by category; in a conversation only a back arrow, the title, one
// Tools menu and "Finish and get feedback"; Improve a text gets a tone choice and
// "Copy polished version"; the monthly cost and the saved-data button are admin-only.
// v125: the partner's voice (Female / Male) can also be chosen in the adult Tools menu,
// kept in step with Settings; tapping one plays a short sample.
// v126: the school placement test never places a high-school student (grade 9-12) below
// grade 5, and no longer asks them preparatory-year questions; a teen already placed
// below grade 5 by the old test takes the test again on their next visit.
// v127: the high-school floor moves from grade 5 to grade 8: a teen who fails the
// placement test restarts in grade 8; one placed below grade 8 takes the test again.
// v130: the light theme is bone-led (midnight text, neutral fills, no blue areas) and is
// the default; a theme already chosen on a device is kept. Dark theme unchanged.
// v131: grade 2 units 5, 8, 9, 11 and 32 use mascot pictures (assets/lessons/g2)
//      instead of emoji that did not match the word.
// v132: grade 2 words no picture can show (why, surname, tomorrow) are matched with
//      their Romanian meaning, read or heard, instead of an emoji.
// v133: no family names or addresses in the public code. After sign-in the app
//      asks the Worker for the account's own family (js/my-family.js). Needs the
//      extended GET /me/family on the Worker FIRST. Invited parents now get the
//      Drive progress report.
const CACHE_VERSION = "english4me-v133";

// Critical, visible assets pre-cached on install (before `activate` deletes the
// previous cache). Without this, a CACHE_VERSION bump left a window with no
// cached fallback: if a large image's network fetch hiccuped on the first
// reload, its onerror permanently swapped it for an emoji. Pre-caching closes
// that gap — the fetch handler's offline branch can serve these immediately.
const PRECACHE = [
  "./",
  "index.html",
  "css/style.css",
  "css/redesign.css",
  "js/app.js",
  "manifest.webmanifest",
  "assets/brand/mark.svg",
  "assets/brand/logo.svg",
  "assets/brand/logo-white.svg",
  "assets/brand/logo-stacked.svg",
  "assets/brand/logo-stacked-white.svg",
  "assets/brand/favicon.svg",
  "assets/brand/logo-anim.svg",
  "js/logo-anim-v3.js",
  "assets/brand/icon-192.png",
  "assets/socatei/bobo-sticker.png",
  "assets/socatei/sushi-sticker.png",
  "assets/socatei/fizz-sticker.png",
  "assets/socatei/maki-sticker.png",
  "assets/socatei/bobo-face.png",
  "assets/socatei/fizz-face.png",
  "assets/socatei/sushi-face.png",
  "assets/socatei/login-scene.svg",
  "js/mascot.js",
  "assets/mascot/bobo-idle.webp",
  "assets/mascot/bobo-wave.webp",
  "assets/mascot/bobo-happy.webp",
  "assets/mascot/bobo-oops.webp",
  "assets/mascot/bobo-think.webp",
  "assets/mascot/bobo-party.webp",
  "assets/mascot/bobo-chip.webp",
  "assets/mascot/fizz-chip.webp",
  "assets/mascot/sushi-chip.webp",
  "assets/mascot/maki-chip.webp",
  "assets/mascot/maki-idle.webp",
  "assets/mascot/maki-wave.webp",
  "assets/mascot/maki-happy.webp",
  "assets/mascot/maki-oops.webp",
  "assets/mascot/maki-think.webp",
  "assets/mascot/maki-party.webp",
  "assets/mascot/otto-chip.webp",
  "assets/mascot/otto-idle.webp",
  "assets/mascot/otto-wave.webp",
  "assets/mascot/otto-happy.webp",
  "assets/mascot/otto-oops.webp",
  "assets/mascot/otto-think.webp",
  "assets/mascot/otto-party.webp",
  "assets/mascot/rex-chip.webp",
  "assets/mascot/rex-idle.webp",
  "assets/mascot/rex-wave.webp",
  "assets/mascot/rex-happy.webp",
  "assets/mascot/rex-oops.webp",
  "assets/mascot/rex-think.webp",
  "assets/mascot/rex-party.webp",
  "assets/mascot/spike-chip.webp",
  "assets/mascot/spike-idle.webp",
  "assets/mascot/spike-wave.webp",
  "assets/mascot/spike-happy.webp",
  "assets/mascot/spike-oops.webp",
  "assets/mascot/spike-think.webp",
  "assets/mascot/spike-party.webp",
  "assets/mascot/fizz-idle.webp",
  "assets/mascot/fizz-wave.webp",
  "assets/mascot/fizz-happy.webp",
  "assets/mascot/fizz-oops.webp",
  "assets/mascot/fizz-think.webp",
  "assets/mascot/fizz-party.webp",
  "assets/mascot/sushi-idle.webp",
  "assets/mascot/sushi-wave.webp",
  "assets/mascot/sushi-happy.webp",
  "assets/mascot/sushi-oops.webp",
  "assets/mascot/sushi-think.webp",
  "assets/mascot/sushi-party.webp",
];

self.addEventListener("install", (event) => {
  // Activate this new worker immediately instead of waiting for every old
  // tab to close — so an updated worker (e.g. a new CACHE_VERSION) takes
  // over as soon as the app is reopened.
  self.skipWaiting();
  // Warm the new cache with the critical assets up front. allSettled + per-item
  // try/catch so one slow/failed asset never aborts the whole pre-cache.
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_VERSION);
      await Promise.allSettled(
        PRECACHE.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "reload" });
            if (res && res.ok) await cache.put(url, res);
          } catch { /* best-effort; the fetch handler still tries the network */ }
        })
      );
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Clean up old caches. If the new cache is warm (the install pre-cache
      // succeeded) drop every old one. If it is cold — e.g. the app was reopened
      // offline — keep only the single most-recent old cache as a fallback and
      // drop the rest, so assets still load from the previous version without old
      // caches ever accumulating. caches.match() in the fetch handler searches
      // all caches, so a retained older cache still serves.
      const cache = await caches.open(CACHE_VERSION);
      const warm = await cache.match("js/app.js");
      const others = (await caches.keys()).filter((k) => k !== CACHE_VERSION);
      const ver = (k) => parseInt((k.match(/\d+/) || [0])[0], 10);
      others.sort((a, b) => ver(a) - ver(b)); // oldest first, newest last
      const toDelete = warm ? others : others.slice(0, -1); // cold: keep newest as fallback
      await Promise.all(toDelete.map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Only ever touch our own GET requests. Google auth, the Worker API, and
  // Drive uploads (cross-origin, POST/PATCH) must pass straight through
  // untouched — never cache or interfere with them.
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) {
    return; // default browser handling
  }

  event.respondWith(
    (async () => {
      try {
        // `cache: "reload"` bypasses the BROWSER's HTTP cache, so we hit the
        // network for real. Without it, GitHub Pages' 10-minute max-age meant a
        // just-uploaded file kept serving its old version for up to 10 minutes
        // even though this worker is "network-first" — which broke the lesson
        // menus after a deploy (one stale module took the whole import chain
        // down). This is what actually delivers the "a fresh upload always
        // wins the moment the phone is online" promise above.
        const fresh = await fetch(request, { cache: "reload" });
        // Keep a copy of same-origin GETs for offline fallback only.
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE_VERSION);
          cache.put(request, fresh.clone());
        }
        return fresh;
      } catch (err) {
        // Offline: serve the cached copy if we have one, otherwise fall back
        // to the cached app shell for navigations.
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === "navigate") {
          const shell = await caches.match("index.html");
          if (shell) return shell;
        }
        throw err;
      }
    })()
  );
});
