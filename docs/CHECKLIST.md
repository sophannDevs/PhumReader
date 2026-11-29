# PhumiReader V2.1 – implementation checklist

Merged on 2026-11-10 from the V2.1 pack checklist (T01–T42) and the finished V1 list (now `docs/CHECKLIST-v1.md`,
53 / 53 done, with its assumptions 1–110 that still apply unless an assumption below replaces them).

One task at a time, in order. Each task: build → `npm run lint && npm run typecheck && npm run build` → tick → commit
`Fxx: …` or `Txx: …`. "Screens" refers to `design/screens/`; "Spec" refers to the section in `design/spec.md`;
"Prototype" refers to `design/prototype-src/<Page>/`.

- Demo mode is removed (V2-110): the website always uses the real API in `backend/`. There are no demo logins, no
  `?demo=` flags and no `NEXT_PUBLIC_DEMO`. The seeded accounts are in README.md; the dev sign-up code is 123456.

**Work order:** F01–F04 → T14 → F05–F09 → T13 → F10 → T16 → F11 → T18 → F12 → F13 → T21 → F14–F19 → F20–F23 →
T32 → T33 → T34 → F24–F27 → T39–T42 (all done 2026-11-11) → T43 → T44 → T45. A V2.1 task marked "→ Fnn" is ticked
when that Fix task is done.

## Fix: finished V1 work that differs from V2.1

- [x] F01 Store and demo accounts: every key in Spec §0 "Simulated state" (`subs`, `read`, `pos`, `settings`,
  `readerBg`/`readerWidth`, `novel`, `prefs`, `notifRead`/`notifGone`/`notifPrefs`, `blocked`, `reports`, `myWorks`,
  `reviewNotes`, `welcomeNext`, `helpPrefill`, `receipt`, `legalDoc`) with a persist migration from the V1 keys;
  the three demo accounts with roles; demo orders TW-48213377 (paid) and TW-48190012 (failed). → T03
- [x] F02 Foundations: `/dev/foundations` page matching screen 00; shadcn components from foundations.md §4 that are
  missing (hand-written on `radix-ui`, no downloads); status badge variants (§8); Khmer dates and times in ICT with
  Khmer month names. → T02, T04
- [x] F03 Site chrome: logo (done in the upgrade), language pill (shows the other language), coin chip, bell with the
  red unread count, avatar menu (My library, Notifications, Get coins, Creator dashboard, Settings, Log out); header
  nav Home / Rankings / Genres / Web novels (Genres with format=novel); footer columns Read / Create / Help and the
  language switch; tab bar Home / Search / Library / Coins / Me; ≤420 px gaps. Screens 01-home-*. → T05
- [x] F04 Shared patterns: restyle SeriesCard, ContinueCard, RankRow, EpisodeRow, EmptyState, ErrorState to V2.1; add
  OptionCard, StepsBar, StatCard, Timeline, UndoBar, SaveBar, ListRowActions, ResumeChip, FastPassLockCard. → T06
- [x] F05 Home: spotlight (main hero + "Featured this week", no autoplay), genre picker → "Recommended for you",
  Daily updates (day tabs with counts, type filter, "New today", 6 cards + "Show all N"), Trending (top 3 larger),
  Browse by genre with counts + "Surprise me", Web novels, creator CTA; states. Spec §1 · Screens 01. → T07
- [x] F06 Series page: hero with progress line, Episodes tab (Fast Pass card with countdown, toolbar with Go to #,
  grouped list, "Free Nov 26 · in 21 days", badges, "Show 12 more"), About with Report, comments preview → Comments
  page, phone sticky bar, unavailable series state. Spec §2 · Screens 02. → T08
- [x] F07 Unlock dialog: single (5) or all Fast Pass episodes (15), balance and "after unlocking", log-in hand-off,
  "You need N more coins" → Coins (`shopReturn`, `pendingUnlock`) → reopen. Spec §2, §6. → T09
- [x] F08 Comic reader: bars with progress, episode list, settings panel (scroll/page, dark/light, full/narrow,
  auto-next, data saver → `settings`), page-by-page taps and ← →, resume chip from `pos`, end of episode (like,
  subscribe, share, report, 5 s auto-next, next card, top comments), Fast Pass lock screen. Spec §3 · Screens 03. → T10, T11
- [x] F09 Novel reader: settings popover (size, theme, font, spacing; first visit from Settings), progress, resume
  chip, locked chapter teaser + unlock card, chapter end with creator's note and Report. Spec §4 · Screens 04. → T11, T12
- [x] F10 Log in / Sign up / Forgot on `/login` (`?mode=signup`, `?mode=forgot`; the V1 routes redirect): context
  line, language toggle, Caps Lock warning, Remember me, Google / Facebook / Apple, sign-up name / email (taken
  check) / strength meter / confirm / app language / birth year (under 13 blocked, 13–17 note) / terms, code with
  resend after 30 s, forgot → code → new password; new accounts → `/welcome`. Spec §5 · Screens 05. → T15
- [x] F11 Coins: steps bar, balance "≈ N Fast Pass episodes", "Almost there" + "Covers it", packs with bonus % and
  "You get N", methods, pay (10-minute countdown, placeholders), processing, success with 5 s auto-return and "Stay
  here", failed / expired, trust notes, history rows → Receipt, FAQ. Spec §6 · Screens 06. → T17
- [x] F12 My library: tabs Subscribed / Recently read / Unlocked, "New episodes" filter, sort, edit mode with select
  all + remove + 6 s Undo, guest banner, empty states. Spec §8 · Screens 08. → T19
- [x] F13 Settings: side menu and section cards (Account, Reading, Language and region, Notifications, Privacy and
  safety, Coins and payments, Account actions), inline password change, story languages, blocked accounts, your
  reports, DELETE dialog, save bar. Spec §12 · Screens 12. → T20
- [x] F14 Search page: landing (recent + trending), tabs with counts, filters (genre, day, sort), highlight, Subscribe
  / Follow, "Did you mean", show more (6), states. Spec §7 · Screens 07. → T22
- [x] F15 Rankings: lists Trending / Popular / New / Rising, filters (format, genre, period), top 3 cards, movement,
  "How rankings work", show more, empty. Spec §10 · Screens 10. → T23
- [x] F16 Genres / Web novels on `/genres?g=&format=` (the V1 `/genres/[genre]` redirects): chips with counts, coloured
  banner, filters (format, status, day, sort), "Clear filters (N)", 6/4/3 grid, show more, empty. Spec §11 · Screens 11. → T24
- [x] F17 Help center: search + popular searches, 6 topic cards, 17 articles with links and "Was this helpful?",
  contact form (topic, email, order number for payments, message 20+, screenshot, ticket T-xxxxx), pre-fill from a
  receipt. Spec §19 · Screens 19. → T25
- [x] F18 Policies on `/legal/[doc]` (terms, privacy, refund, community, creator; `/terms` and `/privacy` redirect): side
  menu, short version, on this page, numbered sections, template warning, Khmer "coming before launch". Spec §20 · Screens 20. → T26
- [x] F19 Error pages: 404 (address, did you mean, search, popular), 500 (retry fails once, reference with copy),
  offline (tips, auto return), `/maintenance`, series unavailable; illustration, code badge, en/km toggle. Spec §9 · Screens 09. → T27
- [x] F20 Creator layout (CreatorNav) + dashboard: stat cards, 14-day chart, My series filters with status-based
  actions, to-do, new comments with reply and like, new-creator 3-step guide. Spec §14 · Screens 14. → T28
- [x] F21 Create series on `/creator/new`: 4 steps, error summary, autosave draft, tags, cover checklist, publishing,
  submit → in review (`myWorks`, admin queue). Spec §15 · Screens 15. → T29
- [x] F22 Upload episode on `/creator/upload?series=`: image list (progress, reorder, remove, size errors), novel text
  with word count, release now / scheduled (ICT), Fast Pass, comments, creator's note, checklist, phone preview,
  sticky bar, success. Spec §16 · Screens 16. → T30
- [x] F23 Manage series `/creator/series/[id]` with tabs (episodes, details, fast-pass, settings), edit / hide /
  delete, changes requested list + resubmit. Spec §21 · Screens 21. → T31
- [x] F24 AdminShell (dark top bar, side menu with counts) + overview; admin demo login only. Spec §22 · Screens 22-admin-overview. → T35
- [x] F25 Admin series review (queue, flags, checklist, approve / request changes / reject, `reviewNotes`, undo). Screens 22-admin-series-review. → T36
- [x] F26 Admin reports (priority, detail, actions, reporter status, undo). Screens 22-admin-reports. → T37
- [x] F27 Admin payments (refunds with eligibility, paid but no coins → Add coins). Screens 22-admin-payments. → T38

## Phase A – Foundations
- [x] T01 Project setup: Next.js app (npm), Tailwind, shadcn/ui init, lucide, next-intl (en, km), fonts (Inter, Kantumruy Pro, Noto Serif), scripts (typecheck, test:e2e). Copy design/assets → public, demo-data → src/data. Spec §0 (V1 T01–T03; V2.1 data copied in the upgrade)
- [x] T02 Design tokens + shadcn theme in globals.css; Khmer type rules; add the shadcn components listed in foundations.md §4. Build a `/dev/foundations` page that matches screen 00. Screens 00 → F02
- [x] T03 Data layer: typed demo-data helpers, `demo-api.ts` (delay + ?demo flags), zustand store with every key in Spec §0 "Simulated state" (prefix `phumireader.`) → F01
- [x] T04 i18n: generate messages/km.json from design/i18n/km-dictionary.json (`npm run i18n:km`, done in the upgrade), plus a language switch that saves to the store; Khmer date and time formatters (ICT) → F02
- [x] T05 Layout: SiteHeader (search trigger, language button, coin chip, bell, avatar menu, logo), SiteFooter, MobileTabBar, ⌘K search dialog, toasts. Check the header at 390 px logged in. Screens 01-home-search-open, 01-home-account-menu → F03
- [x] T06 Shared patterns: SeriesCard, ContinueCard, RankRow, EpisodeRow, OptionCard, StepsBar, StatCard, Timeline, EmptyState, ErrorState, UndoBar, SaveBar → F04

## Phase B – Reading
- [x] T07 Home (all rows, genre picker, daily updates, states). Spec §1 · Screens 01 → F05
- [x] T08 Series page: hero, progress, episodes tab (Fast Pass card, toolbar, grouped list), About, comments preview, phone sticky bar. Spec §2 · Screens 02 → F06
- [x] T09 Unlock flow: single or bundle dialog, log in hand-off, short of coins → Coins → return and reopen (`shopReturn`, `pendingUnlock`). Spec §2, §6 → F07
- [x] T10 Comic reader: bars, episode list, settings panel, scroll and page modes, resume chip, auto-next, end-of-episode, arrow keys. Spec §3 · Screens 03 → F08
- [x] T11 Fast Pass lock screen in the comic and novel readers. Screens 03-viewer-locked, 04-novel-locked → F08, F09
- [x] T12 Novel reader: settings (size, theme, font, spacing; defaults from Settings), resume, chapter end. Spec §4 · Screens 04 → F09
- [x] T13 Comments page + CommentThread (pinned, spoilers, replies, edit/delete, sort, creator filter). Spec §23 · Screens 23
- [x] T14 Report and Block dialogs (global), hiding blocked comments. Spec §0 · Screens 02-series-report-comment, 17-creator-profile-report-sent

## Phase C – Account and money
- [x] T15 Log in / Sign up / code / Forgot / New password (zod rules, demo accounts, returnTo). Spec §5 · Screens 05 → F10
- [x] T16 First-time setup /welcome (3 steps, real notification permission request, picks). Spec §24 · Screens 24
- [x] T17 Coins: steps, packs, "Covers it" pre-select, methods, pay (countdown, placeholders), processing, success with auto-return, failed/expired, history, FAQ. Spec §6 · Screens 06 → F11
- [x] T18 Receipt page (paid / failed / refunded) and Help pre-fill. Spec §25 · Screens 25
- [x] T19 My library (tabs, filter, sort, edit mode, undo, guest banner). Spec §8 · Screens 08 → F12
- [x] T20 Settings (all sections, password rules, save bar, delete dialog, blocked accounts, your reports). Spec §12 · Screens 12 → F13
- [x] T21 Notifications (inbox, groups, read/unread, remove + undo, alert settings) and the header bell count. Spec §13 · Screens 13

## Phase D – Discovery and help
- [x] T22 Search page (landing, tabs, filters, highlight, did-you-mean, show more). Spec §7 · Screens 07 → F14
- [x] T23 Rankings. Spec §10 · Screens 10 → F15
- [x] T24 Genres / Web novels. Spec §11 · Screens 11 → F16
- [x] T25 Help center (search, topics, articles, feedback, contact form with validation and pre-fill). Spec §19 · Screens 19 → F17
- [x] T26 Policies /legal/[doc] (5 documents from demo-data `policies`, template warning). Spec §20 · Screens 20 → F18
- [x] T27 Error pages: not-found, error boundary (retry), offline (online event), maintenance, series unavailable; en/km. Spec §9 · Screens 09 → F19

## Phase E – Creators
- [x] T28 Creator layout (CreatorNav) + dashboard (stats, chart, My series with status-based actions, to-do, comments, new-creator state). Spec §14 · Screens 14 → F20
- [x] T29 Create series wizard (4 steps, validation, tags, cover, autosave draft, submit → review). Spec §15 · Screens 15 → F21
- [x] T30 Upload episode (image list with progress, reorder, size errors; novel text; schedule; Fast Pass; checklist; preview). Spec §16 · Screens 16 → F22
- [x] T31 Manage series (episodes, details, Fast Pass, settings, changes requested + resubmit). Spec §21 · Screens 21 → F23
- [x] T32 Creator public profile (reader and owner views, edit, follow, report/block). Spec §17 · Screens 17
- [x] T33 Earnings (period, stats, chart/table, by series, payouts, add method dialog). Spec §18 · Screens 18
- [x] T34 Become a creator landing + calculator. Spec §26 · Screens 26

## Phase F – Admin
- [x] T35 AdminShell + overview (counts, waiting longest, recent decisions); admin demo login only. Spec §22 · Screens 22-admin-overview → F24
- [x] T36 Admin series review (queue, auto-check flags, checklist, approve / request changes / reject, `reviewNotes`, undo). Screens 22-admin-series-review → F25
- [x] T37 Admin reports (priority order, detail, actions, reporter status update, undo). Screens 22-admin-reports → F26
- [x] T38 Admin payments (refunds, paid-but-no-coins). Screens 22-admin-payments → F27

## Phase G – Quality
- [x] T39 Khmer pass: every page in km at 390/768/1440; no clipped text; `lang="km"`; fix long strings
- [x] T40 Accessibility pass (keyboard, focus, dialogs, labels, contrast) and reduced motion
- [x] T41 Playwright e2e for the 6 key flows in Spec "Key flows to test end to end" (and update the V1 tests for the new routes)
- [x] T42 Final review: no "Toonwave"/"PhumReader" left in the UI, placeholders visible, all ?demo states work, README for running the demo

## After V2.1 (added 2026-11-11)
Follow-ups found after T42. The API work for V2.1 features that only save on the device is in
docs/BACKEND_CHECKLIST.md, "V2.1 API additions" (V21-01 … V21-07).
- [x] T43 Badges 22 px tall with 8 px side padding, like the prototype's `.badge` (ours: 20 px, 6 px). Check the rows
  and cards that line badges up with text at 390 and 1440 px.
- [ ] T44 Khmer: native review of every `km` string (launch blocker A12), and decide the digits: numbers filled into
  messages print Latin digits, while the dictionary's fixed strings use Khmer digits (V2-61). Apply the decision
  everywhere (one formatter, not per page).
  Done 2026-11-11: the digit rule and its formatter (V2-67), and the review pack `docs/KHMER_REVIEW.md` +
  `docs/khmer-review.csv` (`npm run i18n:review`; `-- --apply <csv>` reads the reviewer's corrections back).
  Open until a native speaker has reviewed the strings and the corrections are applied.
- [x] T45 Real-API e2e for the V2.1 screens: `e2e/real.spec.ts` (23 tests) all describe the V2.1 screens and pass against
  the local backend with S3 storage (`npm run test:e2e:real`, 23 passed, none skipped; about 8 minutes). Needs the
  backend on :8080 and `npm run services:docker:up` (Redis, S3 storage, Mailpit). → P6-03
  Done 2026-11-11 (V2-68): tests 1–8, 14 and 15 rewritten for V2.1. Done 2026-11-12 (V2-82): tests 9–13 rewritten
  (Create series wizard with a real cover upload, image rules, comic episode with 60 images at 10 Mbps, novel
  chapter from plain text, creator writes through the API with the review rule); test 10 needed no change.
  Found while running it on this machine: (1) `.env.local` sets `NEXT_PUBLIC_DEMO=1`, so the "real" build was a demo
  build; `playwright.real.config.ts` now sets `NEXT_PUBLIC_DEMO=0` for its build. (2) RustFS sends no CORS headers,
  so the browser's direct upload to storage failed; the `storage-bucket` job in docker-compose.yml now sets a CORS
  rule (run `docker compose run --rm storage-bucket` once on an existing setup). (3) Test 14 left the page before
  the report decision's 6-second Undo window ended, so the hide was never sent; it now waits for the response.
  The API allows only a few sign-ups per hour from one address: after many runs in a row, clear the
  `phumreader:rl:signup:*` keys in Redis.
- [x] T46 No coin balance for logged-out visitors: header chip, series Fast Pass card and Coins page (owner decision
  2026-11-11; the design shows them). V2-66
- [x] T47 Import webtoon HTML episode: on Upload episode, import a km_tool webtoon `index.html` plus the panel PNGs;
  speech bubbles, scene text and SFX are drawn over the panels in the reader; real mode saves them through V21-09.
  V2-98 to V2-109
- [x] F-novel-comments Comments at the end of a novel chapter (2026-11-13). V2-39, V2-93
- [x] F-quality Frontend quality pass (2026-11-13), no change in behaviour: dead code removed (`reader-discover.tsx`,
  `SkeletonText`, `SkeletonForm`, three store hooks, four selectors, `formatDateTime`, `stripMarks`, the `queryKeys`
  aggregator); one copy each of the eight demo-api view-model types, `getDemoFlag` (`src/lib/demo-flags.ts`),
  `readSize`, `editDistance`, the weekday lists and `FAST_PASS_AHEAD`; shared `LangPills` / `useSwitchLocale`,
  `useCopyLink`, `useCoverUploadErrorText`; inline query keys moved into `src/lib/api/keys.ts` (same arrays, only
  `src/lib/me.ts:204` stays inline). Lint, typecheck, 525 Vitest tests, build and the 64 demo Playwright tests pass;
  `e2e/real.spec.ts` was not run (no backend on :8080). Visible differences: V2-89, V2-90. Open gaps: V2-92.

## Assumptions (V2.1)
(V1 assumptions 1–110 are in docs/CHECKLIST-v1.md. Anything guessed for V2.1 goes here, with the task ID.)

- V2-1 (upgrade) **Series records**: V2.1 series only keep `episodes` (the free ones). `npm run data:sync` writes
  src/data/demo-data.json from design/demo-data.json in the V1 series shape (which the backend seed also reads):
  every series gets 3 Fast Pass episodes after the free ones (`episodeRule`), also the 9 "completed" ones, as in the
  prototype (Glass Compass is "completed" but has Fast Pass on every screen).
- V2-2 (upgrade) **Slugs**: five V2.1 slugs lost characters when generated (`tiny-dragon-caf`, `ember-co`,
  `salt-thunder`, `silk-steel`, `volt-vale`). `src/data/demo.ts` keeps the V1 slugs (`tiny-dragon-cafe`,
  `ember-and-co`, …) so existing links, e2e tests and the backend seed still match.
- V2-3 (upgrade) **Coin pack prices**: the V2.1 packs have no price fields; the app keeps `[PRICE USD]` / `[PRICE KHR]`.
- V2-4 (upgrade) **Old names that stay**: the Java package `app.phumreader`, the backend settings `phumreader.*`, the
  backend seed account `creator@toonwave.app` and the generated `src/lib/api/schema.d.ts` keep the old spelling
  (backend code, out of V2.1 scope).
- V2-5 (upgrade) **Storage**: old `phumreader.*` and `toonwave.*` keys are copied to `phumireader.*` once
  (`src/lib/storage-migration.ts`, run by StoreHydrator before the store loads), then removed. `phumreader.` wins
  over `toonwave.`. There is no first-paint script any more (the site was light only; V2-88 adds `themeInitScript` back), which
  also ended React's "script tag" console error on client navigations.
- V2-6 (upgrade) **Khmer strings**: `npm run i18n:km` copies the dictionary's Khmer for every English string that is a
  dictionary entry (109 strings changed); everything else keeps the V1 Khmer.
- V2-7 (upgrade) **No downloads**: missing shadcn components are written by hand on the installed `radix-ui` package
  instead of `npx shadcn add`; charts are plain SVG/CSS (no chart library).
- V2-8 (upgrade) **Real mode**: V2.1 features the API does not have yet (after V21-07: the dashboard chart and
  comments, the creator profile's Updates tab, and the Google and Facebook toggles in Settings, V2-81) run on the
  local store in real mode too. Reports, blocking, welcome picks, earnings, the creator profile, admin payments, the Help form and
  votes use the API now. Notifications use the API since V21-03 (V2-70).
- V2-9 (F01) **Store field names**: one persisted object (`phumireader.app`, version 2). The spec's keys map to
  `subs` → `subscriptions`, `read` → `lastRead`, `novel` → `novelSettings`; `receipt` and `legalDoc` are URL
  params (`/coins/orders/[id]`, `/legal/[doc]`). Extra keys for prototype state: `welcomed`, `recentSearches`,
  `profile`, `payoutSet`, `draftSeries`, `adminLog`. Version 1 data migrates (new keys get defaults; the demo
  purchase rows get TW-48213377 / TW-48190012).
- V2-10 (F01) **Demo roles**: reader → READER; creator → READER + CREATOR; admin (moderator) → READER + CREATOR +
  ADMIN, so the moderator can also open creator pages. Accounts made by sign up are readers.
- V2-11 (F01) **Order numbers** are `TW-` + 8 digits (V1 Assumption 10 used `PR-`). The two demo rows stay
  display-only and don't end the first-purchase offer.
- V2-12 (F03) **Light only**: the site no longer follows the OS dark mode (foundations.md "Light theme only"). The
  stored theme (light / dark / system, synced with the API) is the *reader* theme from Settings > Reading.
  Superseded by V2-88: the site now follows the Settings theme.
- V2-13 (F03) **Header**: an "Admin" item is added to the avatar menu for admin accounts (not in the design, which
  only shows the reader menu). The phone Search tab opens the Search page (V1 opened the ⌘K palette).
- V2-14 (F03) **Footer social buttons** (Facebook, Telegram, YouTube) go to `/coming-soon?topic=…` until the real
  pages exist.
- V2-15 (F05) **Series hooks**: the one-line hooks under titles ("Recommended for you", Web novels) are not in
  demo-data.json; `src/data/hooks.ts` holds the prototype's 26 hooks, other series use "An ongoing {genre} story, new
  every {day}." (demo content, English in both languages).
- V2-16 (F05) **Spotlight tags** come from `homeHero` in the demo data ("Season 2", "New episode", "Web novel"), not
  the prototype's longer wording ("Season 2 is here", …). The spotlight is hidden while the feed fails or is empty.
- V2-17 (F05) **Daily updates** now get every series per weekday from the feed (V1 filled short days with UP series,
  Assumption 59). In real mode the counts are whatever the API's home feed returns per day.
- V2-18 (F04/F05) **Shared V2.1 primitives** live in `src/components/pr/v2-primitives.tsx` (StateBox, Chip,
  Segmented, Eyebrow, SectionHead, `phoneSwipeRow`). SeriesCard, ContinueCard and RankRow follow the V2.1 classes;
  OptionCard, StepsBar, StatCard, Timeline, UndoBar, SaveBar, ListRowActions, ResumeChip and FastPassLockCard are
  built with the first page that uses them. Buttons: `lg` is 44 px / 22 px padding / 15 px text / 10 px radius.
- V2-19 (F02) **/dev/foundations** is a developer reference (screen 00) built from the real components. It renders only
  in development builds (404 in production) and is English only, like V1's `/dev/kit`.
- V2-20 (i18n) **Messages per namespace**: `src/messages/<locale>/<namespace>.json`, merged by the generated
  `src/messages/<locale>/index.ts` (`npm run i18n:index`); `npm run i18n:km [-- <namespace>…]` works per namespace.
- V2-21 (T14) **Report and Block** is one app-wide dialog (`ReportProvider` in `src/lib/query.tsx`, `useReport()`).
  Demo: reports are stored locally (`reports`, case numbers R-20481 up) and blocking is local (`blocked`). Real mode
  (V21-04): callers send the report to the API (`onSend`: comments, series, episodes, and accounts, V2-77) and the
  case number is the API's; blocking is `GET /me/blocks` and `PUT` / `DELETE /users/{id}/block`; `ModerationSync`
  fills `reports` ("Your reports") and `blocked` from the account.
- V2-22 (F06) **Series details come from the data**: Glass Compass shows "Completed" (its `status`; the prototype hard-codes
  "Ongoing"); tags are built from the data (#genre, #format, #language); the sidebar moves under the tabs below 1024 px.
- V2-23 (F06) **Unavailable series**: `?demo=unavailable` on any series page in the demo; in real mode a 404 for a series
  that is still in the reader's subscriptions. Similar series: same genre first, then trending comics.
- V2-24 (F06) **Fast Pass countdown and Up next**: a Fast Pass episode's `date` is its free date, counted from the pinned
  demo today (real mode: today in ICT). "Up next" is the episode after the last one read; the phone sticky bar shows once
  the whole hero is out of view.
- V2-25 (F07) **Bundle unlock**: one demo call plus store updates; the real API unlocks each episode in turn (episodes
  already unlocked stay unlocked if one fails), then the reader opens the first one. Coins needed = one episode's price.
- V2-26 (T13) **Comments page data**: demo `commentThreads`, shared by every series and episode; creator comments take the
  series' creator name. Posted comments, replies, edits and deletes last for the visit (prototype); likes persist. Real
  mode: the API's latest 50 comments (post, like, delete, report); replies, edits, spoilers and pins are visit-only.
- V2-27 (F11) **Coins**: pack and method cards stay RadioGroup cards (arrow keys); history shows the 6 newest orders; an
  expired demo KHQR code adds a Failed row; a demo order's time is the pinned date plus the real ICT time of day.
  Placeholders stay English on Khmer pages.
- V2-28 (T18) **Receipt**: spending takes the oldest coins first (TW-48213377: 15 spent / 18 unused, as in the
  prototype). States: paid, failed, refunded (demo: `?status=refunded`), cancelled, pending (real mode), not found.
  "Download receipt" is a placeholder toast. Real mode reads `GET /coins/orders/{number}`.
- V2-29 (F12) **Library**: a new demo login starts with no subscriptions or unlocks (the prototype shows 10 demo
  subscriptions). Recently read = the demo continue-reading entries plus series opened on this device; removing hides
  them (`historyHidden`). New-episode counts per series follow the prototype (UP series: id % 3 + 1).
- V2-30 (T21) **Notifications** run on the store in demo mode; the demo's notification text is English demo content in
  Khmer too (real mode writes each item in English or Khmer, V2-70); quiet hours default to 10:00 PM – 7:00 AM (the
  design screen shows 12:00 AM twice, a prototype select bug).
- V2-31 (F13) **Settings save**: account, reading, region, story languages and privacy switches go through the save bar;
  language, blocking, password, photo, download and account actions apply at once. Text size presets A− A A+ A++ =
  16/18/20/22 px in the novel reader. Real mode: name, photo, password, email, devices, log out everywhere and delete use
  the API (delete also asks for the password); reader theme and text size sync to /me/settings, and so do all the
  alert settings since V21-03 (saved on /notifications, V2-70); the rest stays on the device. V1 "Reset demo data" is gone (not in V2.1); demo "Delete account" clears this device's data.
- V2-32 (F10) **Auth chrome**: /login and /reset show the site header and footer but no phone tab bar (screens 05-*).
  /signup, /forgot and /verify redirect to /login?mode=… (query kept); the step lives in `?mode=`.
- V2-33 (F10) **Forgot password**: the demo resets with a 6-digit code on /login (V2.1 design); the real API emails a
  link, so real mode shows "Check your inbox" and /reset?token= opens the new-password step. A demo reset saves the new
  password as an account on this device (the demo accounts' own passwords keep working).
- V2-34 (F10) **Sign-up checks**: all 4 password rules; birth year is checked in the form and, in real mode, also by the API (V21-07: kept on the account, under 13 refused);
  the three demo emails and accounts made on this device count as taken. Apple sign-in is simulated in the demo and
  "coming soon" in real mode. The 3-try lock is demo only (the API answers 429 after 5 tries).
- V2-35 (F10) **Who gets /welcome**: new sign-ups (also an unconfirmed real-mode login confirmed with the code); social
  logins count as existing accounts.
- V2-36 (T16) **/welcome** has its own top bar (no site header, footer or tab bar), is not gated, and uses the screens'
  3-segment bar with "Step N of 3". Picks come from the demo catalogue in both modes; in real mode "+ Add" subscribes
  through the API. A granted notification permission also turns on push for new episodes.
- V2-37 (F08) **Reader unlocks**: the lock screen's "Unlock for 5 coins" / "Unlock all N" open the shared unlock
  dialog to confirm (the prototype spends at once); "Get coins" and "Log in" go straight to Coins / Log in and the dialog
  reopens on return. Buying coins from a reader returns to that reader page. A locked episode opened by URL shows the lock
  screen (V1 redirected); in real mode a 402 has no panels, so the blurred art is the episode thumbnail.
- V2-38 (F08) **Reader details**: auto-next starts once per episode at 97 % (or the last page) and never opens a locked
  episode; data saver asks for half-width images; top comments are the reader's own new comments then the 3 most liked;
  the episode list and settings popovers stay dark on the light background.
- V2-39 (F09) **Novel reader**: until its Aa popover is used (`novelCustom`), size and theme follow Settings; the lock
  card also offers "Unlock all" when 2 or more chapters are locked; the chapter ends with a comments card (V2-93,
  which replaces the earlier "no comments block"). Reading time comes from the text.
- V2-40 (F14) **Search**: the demo searches the whole catalogue; the real API returns at most 20 results, which the page
  tabs, filters and sorts. Creators come from the results; Follow uses the store's `follows` in both modes. Only Enter,
  a recent / trending / genre click or arriving with `?q=` saves a recent search. "Did you mean" = closest title by edit
  distance. Subscribe asks logged-out readers to log in.
- V2-41 (F15) **Rankings**: series come from the rankings query; all four lists are ordered on the page with the
  prototype's fixed demo numbers (reads per period, views, growth %, movement) until the API supports lists, periods and
  genres. "Last update 9:00 AM" is static.
- V2-42 (F16) **Genres**: `/genres?g=<Genre>&format=comic|novel` (`g` also accepts a slug); status, day and sort are page
  state; `/genres` opens on All genres. The banner count ignores filters (prototype). Series pages link genres here.
- V2-43 (F17) **Help**: articles are translated in the `help` namespace (topics and links from demo data); the contact
  form is simulated in demo mode (random ticket T-xxxxx); in real mode (V21-07) it creates a ticket and emails it to
  `SUPPORT_EMAIL`; screenshots stay in the browser; "Was this helpful?" votes are kept on the account in real mode. Prototype page names map to routes (Shop → /coins, Settings → /settings#…, …).
- V2-44 (F18) **Policies**: policy text stays English (`lang="en"`) on Khmer pages; the ខ្មែរ chip says the Khmer version
  comes before launch. Unknown documents show the 404 (HTTP 200 when streamed, as for series).
- V2-45 (F19) **Error pages**: the language toggle switches the site language on the same address; "Did you mean" is
  the closest series to the address; 500 retry re-renders (demo: the first retry fails, the second works); the reference
  is TW-500-<digest>; `/demo/crash` (demo only) shows the 500 page. /offline now uses the site layout with a small inline
  script for when the service worker serves it without JS. /maintenance is a normal page (nothing switches the site into
  maintenance); "Notify me" is local.
- V2-46 (F20) **Creator studio**: CreatorNav (`src/components/layout/creator-nav.tsx`) picks the tab from the address
  (Manage counts as Dashboard). Demo readers see "Become a creator"; accepting adds the CREATOR role on this device. Real
  mode is unchanged (POST /creator). /creator/series redirects to /creator and keeps `?notice=`.
- V2-47 (F20) **Dashboard data**: demo rows are store `myWorks`; stats, the 14-day chart and comments use the
  prototype's values. Real mode: rows from /creator/series and totals from /creator/dashboard ("All time", no change
  %); chart and comments stay demo data. Draft rows list what the work is actually missing; the greeting follows the ICT
  time of day.
- V2-48 (T32) **Creator profiles**: every creator name in the demo series has `/creators/<slug>`; unknown handles are a
  404 (except the signed-in creator's own `?view=owner`). Followers = the series' subscribers summed; Follow uses store
  `follows`; owner edits are saved with the handle. Demo mode only: in real mode (V21-05) the page reads
  GET /creators/{handle} (any handle; an unknown one is the 404 page), Follow uses the creator's account, Edit profile
  is PATCH /creator/profile, and the series page links to the handle the API sends. The Updates tab (demo posts)
  stays empty. The profile's Report button sends the report to the API (V2-77), and search links creators by the handle
  on each card (V2-74).
- V2-49 (T33) **Earnings**: demo numbers in demo mode; real mode (V21-05) reads GET /creator/earnings (the last 6 months of
  Fast Pass unlocks, by series; "readers" are added up by month) and saves the payout method kind (aba / bank, no
  account details). The payout history lists finished months, paid on the 1st of the next one, "On hold" without a
  method; nothing is paid by the API. Demo: (default period 6 months); published works share 94 % of coins;
  `payoutSet` starts false (warning + "On hold"); the chosen payout method is not stored.
- V2-50 (T34) **Become a creator**: logged out, "Sign up and start creating" goes to sign up with returnTo /creator/new;
  the calculator uses range inputs (readers 10–2000, episodes 1–12) × the Fast Pass price.
- V2-51 (F24) **Admin area**: a `(admin)` route group with AdminShell (no site chrome). Demo checks `isAdmin(user)`;
  real mode asks GET /admin/overview (403 for non-admins). Demo shows "Tuesday, Nov 10" (the queues' waiting times
  are relative to it); the rest of the app stays pinned to Nov 5. The "Prototype data" badge reads "Demo data".
- V2-52 (F24) **Admin decisions**: every decision goes into store `adminLog` with a 6 s Undo bar and a toast; real-mode
  API calls are sent when the Undo window closes (closing the tab within 6 s loses the decision). V1 Users, Content,
  All orders and Audit log stay as extra real-mode menu items (no Undo); demo hides them.
- V2-53 (F25) **Series review**: demo queue = `adminSeriesQueue` + `myWorks` with status "review". Series submitted on
  this device are auto-checked for contact details and similar titles (not watermarks). Approve → "published" (clears
  notes); Request changes → "changes" + `reviewNotes[id]` (the reason keys, translated on Manage series); Reject →
  "draft" (prototype). Real mode (V21-01): the queue is GET /admin/series-review (the API's auto-check flags, Load
  more); each decision calls approve / request-changes (keys + note) / reject after the Undo window; when another admin
  decided first (409 not_in_review) the decision is undone and the queue reloads.
- V2-54 (F26) **Reports**: demo queue = `adminReportQueue` + the reader's own "In review" reports (their content isn't
  stored, so it shows "(Content as reported)"). Real mode (V21-04) settles with the API's own actions: remove = hide, warn =
  remove_warn, suspend = suspend (7 days), No violation = dismiss. Blocked accounts and "Your reports" come from the account
  (`ModerationSync`). Reports on an account (profile) are in the same queue with their own actions (V2-77). The API
  records a warning but sends nothing to the accused (no inbox item for it yet).
- V2-55 (F27) **Payments**: demo rows come from the prototype (`src/lib/admin.ts`); Add coins adds to this device's wallet
  (one device plays reader and admin). Real mode (V21-06): refund requests come from the receipt (POST
  /coins/orders/{n}/refund-request), "Paid but no coins" from PayWay reconciliation (amount mismatch); Refund takes back the
  coins still unused, the money is sent from PayWay's dashboard; `[REFUND WINDOW]` is not enforced. Real mode shows the
  API's lists only (the demo rows are never loaded there): refund requests (GET /admin/refund-requests), "Paid but no
  coins" (GET /admin/stuck-payments; Add coins credits the order once) and paid orders with eligibility, refunded after
  a reason. The overview and the side menu count them too (V2-75).
- V2-56 (F21) **Create series** on `/creator/new` (V1 `/creator/series/new` redirects, keeping the query): the draft
  autosaves to store `draftSeries` ("new" or the work id; `?draft=C3` continues the dashboard draft). Demo: the cover
  is a sample cover from the catalogue ("Demo: a sample cover was added"); Submit adds the work to `myWorks` with status
  "review". Real mode: Save draft creates/updates the series as a draft, Submit saves it and submits it for review
  (V21-01; the same "in review" screen) and the cover is a real upload. Since V21-02 every field is saved and read
  back: second genre, All / 13+ / 16+ / 18+ (`all` / `teen` / `teen16` / `mature`), every update day, the release time
  and the Fast Pass switch. "Both" languages is one series in `["en", "km"]` (separate versions of each episode have no
  design). PUT replaces the whole series, so the settings only Manage series shows (Fast Pass episodes ahead, comments,
  break message) are carried over from the saved series. In real mode a new series starts with Fast Pass on (the API's
  default); demo mode keeps the prototype's off.
- V2-57 (F22) **Upload episode** on `/creator/upload?series=<id>` (`&ep=<n>` edits; V1 episode routes redirect). Demo: the
  series list is `myWorks` minus drafts; images are the creator's own files with a simulated upload (the real width is
  checked: 690–1600 px); publishing adds one to the work's episode count; Save draft only marks it saved. Real mode
  sends the panels, or the novel text as blocks (blank line = paragraph, "# " heading, "> " quote, "* * *" scene
  break). Fast Pass is 5 coins and free for everyone 7 days after release in demo mode (prototype). Real mode (V21-02):
  the release date, hour and Fast Pass switch start from the series (its next update day, release time and series
  Fast Pass) until the creator picks another; a new episode left at the series' Fast Pass sends `useSeriesFastPass`,
  and the "free for everyone on …" date uses the same rule as the API: ceil(ahead × 7 ÷ number of update days) days
  (a weekly series with 3 ahead: 21). An edited episode keeps its own price and days.
- V2-58 (F23) **Manage series** `/creator/series/[id]` with `?tab=episodes|details|fast-pass|settings` (V1 `…/edit` redirects
  to the details tab). Demo: the episode list is generated from the work (`demoEpisodes`); the changes come from
  `reviewNotes[id]` (each with "Mark fixed"), else the two automatic-check items; Resubmit sets the status back to
  "review". Episode edits, story status, break message, extra update days, Fast Pass, comments and hiding the series
  last for the visit. Real mode: GET/PUT the series and episodes, DELETE drafts, hiding the series unpublishes it; the
  reviewer's changes and note come from the API and Mark fixed / Undo / Resubmit are saved there (V21-01). Since
  V21-02 the details (story status with the break message, every update day), the Fast Pass tab (on/off, 1–5 ahead)
  and the comments switch are saved to the API and read back; every save sends the whole series (PUT replaces it).
  Hide / Show one episode calls the API (`hiddenAt`); an episode an admin took down shows "Taken down by PhumiReader"
  without Show. Delete series calls the API and stays blocked once any episode was published (spec §21; the API
  answers 409 `has_published_episodes` too). The Fast Pass description's "free … N days after release" uses the
  API's rule (ahead × 7 ÷ update days, rounded up), which is ahead × 7 for the demo's weekly works as before.
- V2-59 (F23) On phones the prototype's flex-wrap pushes the cover above long Fast Pass rows; we keep the cover beside
  the title on every row (same content, steadier layout).
- V2-60 (F04) **ListRowActions** is built into each list's rows (admin queue, upload image list, Manage episodes, Library
  edit mode) with the shared tokens, rather than as one component; every other pattern in F04 is a shared component.
- V2-61 (T39) **Khmer pass**: every page in km at 390 / 768 / 1440 checked by script for sideways scroll, clipped text and
  `lang="km"` (also Khmer text inside English pages): no problems. The only boxes that overflow are decorative (series
  header backdrop, Home spotlight cover, the cover fan on Log in at 768 px). Numbers filled into messages print in Latin
  digits in Khmer (the CLDR default for km), while the dictionary's fixed strings use Khmer digits ("៣០ ថ្ងៃ"): left for
  the native review to decide.
- V2-62 (T40) **Accessibility pass**: axe-core (WCAG 2.0/2.1 A + AA) on every page at 1440 and 390 px (en) and 1440 px
  (km), plus a keyboard check of the dialogs (focus moves in, Tab stays inside, Escape returns focus). Fixed: the
  accessible name now contains the visible text on Search, both language switches (which also had the wrong `lang`),
  comment likes, Subscribe/Add and Fast Pass episode rows; Library tabs always have a panel; warning text is #92400e
  (prototype `.alert.warn`, was 80 % and 4.4:1). Left as is: axe's experimental label-in-name rule still flags the
  avatar initials and the ⌘K hint (both aria-hidden) and Khmer labels (it matches whole words; Khmer has no spaces).
- V2-63 (T41) **e2e**: the 6 key flows are in e2e/flows.spec.ts (1, 2, 5, 6) and e2e/admin-flows.spec.ts (3, 4); the V1
  demo tests are rewritten for the V2.1 routes. e2e/real.spec.ts (real API, not run in CI) still describes V1 screens;
  updating it needs the backend running, which this office PC can't do.
- V2-64 (T42) **Final review**: no "Toonwave"/"PhumReader" in the UI (the generated API types quote backend setting
  names, which keep the old spelling); the service worker cache is now `phumireader-offline-v2`, so returning visitors
  get the V2.1 offline page. Every placeholder in foundations §8 is on screen. `?demo=empty|error|slow` checked on every
  data page. Settings and Help read only local data in the demo, so the flags change their writes: Save changes and
  the password change now go through the fake API (delay, `?demo=error` fails them). Unused V1 leftovers removed
  (password-rules, image-upload-field, empty message namespaces); unused shadcn/ui primitives stay as the kit. README
  has a "Try the demo" section.
- V2-65 (T43) **Badges** follow the prototype's `.badge` exactly: 22 px tall, 8 px side padding (was 20 px / 6 px), and
  the Fast Pass (`warn`) and `brand` badges have no border, like `.badge-warn` / `.badge-brand`; `warn` text is
  `--warning` #B45309 (4.8:1 on #FFFBEB) instead of #92400E. `danger` (failed payments, not in the prototype) lost its
  border too. The six per-page "h-[22px] px-2" overrides are gone.
- V2-66 (T46) **Coin balance for guests**: the design and spec show the coin balance to everyone, so a logged-out demo
  visitor saw the device's demo wallet ("3"). On the owner's request (2026-11-11) the balance shows only when logged
  in, in both modes: the header chip, the series Fast Pass card's "N coins · Get more" link and the Coins page's "Your
  balance" card. Guests still see the Coins page packs and the Fast Pass card's "Unlock all" (it asks them to log in).
- V2-67 (T44) **Digits in Khmer** (owner decision 2026-11-11): Khmer digits (០–៩) for counts, episode and chapter
  numbers, dates, times and coins; Latin digits for money (US dollar and riel prices, which always arrive as text
  with "$" or "៛"). Numbers filled into messages: `src/i18n/messages.ts` rewrites the Khmer messages once
  (`km-messages.ts`: every printed `{arg}` and `#` becomes `{arg__kh}`), and the translators from
  `@/i18n/translations` / `@/i18n/translations-server` add `arg__kh` with Khmer digits to every call
  (`local-digits.ts`; ESLint blocks importing `useTranslations` / `getTranslations` from next-intl). Codes, ids,
  titles, names and search text keep their digits. Numbers shown outside a message use `<Num>` / `useDigits`
  (cards, rank rows, rankings, series stats and tab counts, episode rows, comment counts, coin chip and packs, steps).
  The Help page's own `{n}` workaround is gone. Not converted: digits written into fixed Khmer strings ("© 2026",
  "3:4", "690–1600 px", "13+"): flagged "Latin digits" in the review doc for the native reviewer; and the demo data's
  English time stamps on comments ("6d").
- V2-68 (T45) **Real-API e2e on V2.1**: `e2e/real.spec.ts` tests 1–8, 14 and 15 follow the V2.1 screens (sign-up with
  birth year and the first-time setup, "+ Subscribe", Library edit mode with Undo, Settings saved with "Save changes"
  where "Dark" is the reader theme and the site stays light (superseded by V2-88: "Dark" now darkens the site), the password form in place, the creator gate and
  dialog, the Creator studio empty state, the V2.1 Reports queue with "Remove content", and the delete dialog that
  asks for DELETE). Users, Content, All orders and Audit log are still the V1 screens (now separate pages). Tests 9–13
  are `test.fixme` until they are rewritten on a PC with S3 storage: without it the backend keeps uploads in memory
  and hands out `memory:` upload addresses that a browser cannot PUT to (test 8 then creates two drafts instead of a
  live series). Running the suite on the office PC also needed: `bootRun` with the Redis auto-configuration
  excluded (the dev profile's empty `REDIS_URL` makes Spring Boot 4.1.2 refuse to start), a real-mode build whose
  type check skips the test files (no Vitest here), and a backend restart after 10 sign-ups in an hour (the per-IP
  sign-up limit is kept in memory without Redis).
- V2-69 (V21-02) **Series fields on the reader pages** (no design for these, so the nearest existing pattern): the
  second genre is a second dark badge in the series hero, joins the About tab's Genre row ("Fantasy, Romance") and its
  tags; genre lists and search keep the main genre (API). Several update days read "Every Mon and Thu" (km
  "រៀងរាល់ថ្ងៃច័ន្ទ និងថ្ងៃព្រហស្បតិ៍") on cards, the hero and About, and "Monday and Thursday" in the full-sentence
  lines (About, end of episode, creator profile); the day filters (Genres, Search) match any of the days and Library's
  "Recently updated" uses the latest one. A series on hiatus shows "On break" (hero badge and About status) and the
  creator's message as "On break: …" under the creator's name; its "New episodes every …" lines are left out and
  the end of an episode says "You’re all caught up. The creator is on a break." The age rating reads All ages / 13+ /
  16+ / 18+. With comments turned off (the series' switch, or the episode's and the series' together on the reader's
  end card) the comment box is replaced by "The creator turned off comments here."; a post the API refuses with 403
  `comments_disabled` shows that line as a toast and reloads the page data. Demo series keep one update day
  (`updateDays` = `[updateDay]`), are never on a break and always allow comments.
- V2-70 (V21-03) **Notifications in real mode**: the inbox is GET /me/notifications per tab (New episodes = the API's
  `episodes`; system items such as the welcome, report outcomes and series review decisions show under All and Unread
  only), 20 at a time with "Load more". The API sends a type and values, and the page writes the title and body in
  English or Khmer (`notifications.item.*`): new episode / chapter, "N people liked your comment" (on the series or
  the episode), payment received / order refunded with the coins and order number, report removed / acted on / no
  violation found, series approved / changes requested (short labels for the review items plus the admin's note) /
  not approved, and the welcome. Today / This week (the 6 days before) / Earlier and the time label (clock, weekday,
  date; the year when it isn't this year) follow `createdAt` in Cambodia time against the real clock (the demo's
  pinned "today" is for demo data only). Clicking an item marks it read and opens: a new episode → the reader (comic
  or novel), a liked comment → the series' comments page (`?ep=` for an episode), a coin order → its receipt
  (/coins/orders/<number>, /coins without a number), a report outcome → the series page, a review decision → Manage
  series (/creator/series/<id>), the welcome → Home. Mark read / unread, remove (Undo for 6 s = restore) and mark all
  read show at once, then the page and the bell read the API again; a failure puts the item back with "Something went
  wrong". The bell is GET /me/notifications/unread-count, shared with the page's Unread tab and "N unread" line, asked
  again on window focus and every 60 s (the open page's list too), so two browsers on one account agree within a
  minute or on switching windows. The alert settings load from the account (GET /me/settings) and every switch,
  the quiet hours and the digest are saved at once with only what changed (PATCH `notifications.types`, `quiet`,
  `digest`); "Saved" after the API answers, and on failure the switch goes back and "Couldn’t save. Try again." shows
  (inline and as a toast). Settings > Notifications ("custom alert choices") reads the account's settings. A granted
  notification permission on /welcome saves "New episodes" push to the account. Not built (no API source yet, V21-03
  design): comment replies, "a Fast Pass episode is now free" items and the daily digest email (the switch is saved).
  The bell does not refresh right after a coin purchase (on the next focus or within 60 s).
- V2-71 (Fix) **"Today" in Home's Daily updates** follows the real weekday in Cambodia (ICT, UTC+7), whatever the
  device's time zone, not the demo's pinned date (replaces V1 assumption 67): the "Today" tab, its green outline and
  "New today" on that day's UP series. The weekday is read in the browser only (`useSyncExternalStore`): the
  prerendered page shell (`cacheComponents`) may not read the clock, so it has no tab picked until the page loads
  (the section shows its loading skeleton then anyway). The open tab follows today until the reader picks a day.
  Library's "Recently updated" (days since the latest update day) and the admin dashboard's date line still use the
  pinned date.
- V2-72 (Fix) **Fast Pass price per episode (real mode)**: the API gives each Fast Pass episode its own price (3–10
  coins, default 5) and sends it on the episode while it is still Fast Pass. The lock card, unlock dialog, episode
  rows, "Unlock for N coins" and the next-episode card show that episode's price (`episodePrice` in
  `src/data/selectors.ts`); a 402's `price` wins over the list's in the comic and novel readers. A bundle ("Unlock all
  N") costs the sum of its episodes' prices (`episodesCost`); this replaces "Coins needed = one episode's price" in
  V2-25 and "Unlock for 5 coins" in V2-37 for real mode. Demo episodes have no price, so the demo stays at 5 everywhere.
  Store `shopReturn` has two optional fields: `price` (the picked episode's price, also when the reader chose the
  bundle) and `novel`, so Coins' "You need N more coins" and its episode / chapter wording survive the trip; stored
  values without them fall back to the demo's 5 and the series' type. Coins' "≈ N Fast Pass episodes" stays an
  estimate at 5 coins (the backend default).
- V2-73 (Fix) **⌘K search (real mode)**: the dialog calls `GET /search` 250 ms after typing stops (up to 8 results; an
  empty query is "Popular now", 6 results) and keeps the last results on screen while the next ones load. "Searching…"
  is a polite live region and a failed request is an alert, both outside the results list (a listbox may hold options
  only). Demo still filters the demo catalogue as you type. It is the same request the Search page uses (V2-40).
- V2-74 (Fix) **Follow on search creators (real mode)** replaces "Follow uses the store's `follows` in both modes" in
  V2-40 for real mode. Every series card carries the creator's account id and profile handle (`creatorId`,
  `creatorHandle`). A creator result reads whether the reader follows them from `GET /me/follows` and saves with `PUT`
  / `DELETE /creators/{id}/follow`: the button changes at once and goes back (with the error toast) if the call fails,
  and it is disabled while it saves or while the list loads. If the list cannot load there is no button. A card without
  an id (an older API) uses the creator's profile (`GET /creators/{handle}`, `following`); without that there is no
  Follow either. Following from a profile or a series page refreshes the follows list, so the buttons agree. Creator
  links use the card's handle (`creatorHref(name, handle)`). Demo keeps the store's `follows` and the name-derived
  handle. Logged out, Follow still asks to log in.
- V2-75 (Fix) **Admin overview and side menu (real mode)**: the admin pages no longer run the demo fetch in real mode
  (`useAdminQueues` loads demo data in demo mode only), so `?demo=` flags do nothing there and the overview waits for
  the API only. The side menu's Payments badge is the open refund requests, as in the prototype and the demo: the
  overview's `openRefundRequests` minus the decisions made on this device. "Paid but no coins" is not in the badge. The
  overview's four cards are the design's: Series to review, Open reports, Refund requests and "Paid, no coins"
  (`openStuckPayments`, "Fix today" / "All done"). The last two replace V1's "Refunded orders" and "Suspended users"
  cards (both lists stay at /admin/orders and /admin/users); `kpi_refunded` and `kpi_banned` are now unused strings and
  stay in the message files. Against an older API without the two counts, the badge and cards count the loaded rows,
  with "N+" while more pages wait.
- V2-76 (Fix) **Admin reports queue (real mode)**: `GET /admin/reports?status=open` is read 20 at a time, with Load more
  under the queue. The header's count is the larger of the loaded rows and the overview's `openReports` minus the
  decisions made on this device (the series queue's rule). The filter chips (All / Urgent / High / Normal) and the side
  menu's urgent marker count the loaded rows only, so the header can say 22 while "All" says 20. When no loaded row is
  left but more pages wait, the "all done" card shows with Load more under it.
- V2-77 (Fix) **Reporting an account (real mode)**: the creator profile's Report button sends the report with
  `POST /users/{id}/report` and the dialog shows the case number R-xxxxx; demo keeps the report on this device.
  Reasons: spam, impersonate, harass, other (other needs 10+ characters). A second open report from the same reader on
  the same account returns the same case. Report and Block are hidden on your own public profile (the API answers 400
  `cannot_report_self`). "Your reports" lists it as "Profile of <name>". In the admin queue the report shows "Reported
  account" with the account's name and status badge (no link: the report names no series) and three actions: "Warn the
  account" (sends `warn`), "Suspend 7 days" (`suspend`) and "No violation" (`dismiss`); nothing can be removed (`hide`
  is 400 `invalid_action`). The decision log reads "account warned" / "account suspended for 7 days". Open, not
  decided: (1) a resolved account report (warned or suspended) shows as "Removed" in the reporter's "Your reports"
  (`CommentService` maps RESOLVED to removed); (2) warning or suspending an account does not close other readers' open
  reports on it (hiding content does close the content's reports); (3) the Report dialog requires details for
  "impersonate", the API does not.
- V2-78 (Fix) **Draft rows on the creator dashboard (real mode)**: `GET /creator/series` has no summary, so each draft's
  summary is read from `GET /creator/series/{id}` (same request and cache key as Manage series) to say what the draft is
  missing (V2-47). While it loads, or if it fails, the summary is unknown: the row shows a skeleton or nothing and does
  not claim anything is missing. The API's placeholder cover counts as no cover. Only drafts are read: one request per
  draft per visit (the app's 30 s cache). Later backend improvement: `summary` / `hasSummary` on `GET /creator/series`.
- V2-79 (Fix) **Library "coins spent" (real mode)**: on the Unlocked tab a series' "N coins spent" is the sum of the
  `coins` of its entries in `GET /me/unlocked` (each unlock's own price), not episodes × 5. If an entry has no `coins`
  (an older API) the page falls back to episodes × the demo's 5. Demo: episodes × 5.
- V2-80 (Fix) **Request data download (Settings, real mode)** (owner decision 2026-11-12): the API has no data export,
  so the Privacy and safety row shows a disabled "Request data download" button with a "Coming soon" badge
  (`errors.codes.comingSoon`) instead of a button that pretends to prepare a file. Demo keeps the simulated flow. A real
  export endpoint is a later task; whether the site must offer a download at all goes to the lawyer review.
- V2-81 (Fix) **Settings options saved to the account (V21-08)**: `/me/settings` now holds `comics` (reading mode,
  image quality, auto-next, data saver, background, width) and `privacy` (region, public library, mature content), so in
  real mode they follow the reader to a new device. `src/lib/settings-sync.tsx` applies the account's values once per
  account after login and saves only the changed keys 500 ms after the last change (same auto-save as theme and reader
  defaults). Still browser only: the Google and Facebook toggles (V2-85). Mature and public library are saved only
  (V2-83).
- V2-82 (T45) **Real-API e2e on a new series**: a new series cannot be published directly (409 `review_required`), so
  the episode tests (11, 12) mark the series live in the database the way "Approve" does, without giving the test
  account the ADMIN role (test 14 checks it is not an admin yet). Test 13 checks the 409 and the submit, then does the
  same. The V1 chapter block editor and the drag-to-reorder of panels no longer exist in V2.1 (plain text with
  `# `, `> ` and `* * *`; reorder with the buttons), so tests 11 and 12 cover what V2.1 has.
- ANIM-1 (animations) **Animate UI**: all motion comes from `@animate-ui/react` (approved by the owner, a new npm
  dependency; it needs the `motion` package). The Radix wrappers in `src/components/ui/` (Tabs, Dialog, Sheet,
  Popover, Tooltip, DropdownMenu, Accordion, Switch, Checkbox, RadioGroup, Toggle, Progress, Carousel, InputOTP)
  were converted with `npx @animate-ui/cli@latest animate <component>`, one component per commit. Avatar and
  ScrollArea are not supported by Animate UI and stay as they were. The package respects `prefers-reduced-motion`.
- ANIM-2 (animations) **Where the effects are used**: SeriesCard (fade and slide in when scrolled into view, a small
  tilt on the cover; cards with `priority` skip the fade so they never delay LCP), ranking, notification and library
  lists (staggered rows, capped at 10 steps), the phone tab bar (a `Highlight` pill slides behind the current tab),
  the header bell badge, the comment Like icon, the reader bar, EmptyState and ErrorState (fade in), `Skeleton`
  (`Shine` loop instead of `animate-pulse`), the checkout success check, and the coin and creator stat counters.
- ANIM-3 (animations) **Khmer digits**: Animate UI's `SlidingNumber` and `CountingNumber` print Latin digits only.
  The header coin chip therefore animates in English and keeps the plain Khmer-digit number (T44) in Khmer. The
  creator and earnings stat cards already show Latin digits, so they count up in both languages (`StatCard countUp`).
- ANIM-4 (animations) **Not in the design pack**: the phone tab bar's sliding pill (`bg-accent`), the cover tilt and
  the stagger on lists are new; the V2.1 prototypes have only the cover hover zoom. Check them against
  `design/screens` before launch. Admin pages have no added motion beyond the converted controls.
- ANIM-5 (animations) **Unit tests**: `src/test/setup.tsx` turns motion animations off
  (`MotionGlobalConfig.skipAnimations`) and adds jsdom stand-ins for `SVGGeometryElement` and
  `Element.animate/getAnimations`, which Animate UI's checkbox and OTP input use. Playwright runs the real animations.
- ANIM-6 (animations) **Skipped**: Animate UI's Page Transition was not added (its install steps were not verified);
  the comment Like icon pops with `Effect` instead. ANIM-15 adds a particle burst on top of that pop. The registry
  icons (Heart, Bell and more) were added app-wide later, in `src/components/animate-ui/icons/`, with the hover
  trigger `AnimateIcon` from `@animate-ui/react/icons`. See ANIM-16.
- ANIM-7 (animations) **Round 2**: the series page now uses Animate UI Tabs (it used Radix directly before), the hero
  fades from half opacity (it holds the LCP cover), episode rows and the sidebar fade in; coin packs stagger in; the
  checkout card eases to the next step's height (`AutoHeight`) and the success check bursts a ring of dots
  (`Particles`; the dots are the brand green, 10 of them, and skipped when motion is reduced); Home sections fade up
  as they scroll into view (the hero stays instant); the Log in / Sign up card and brand panel and each Welcome step
  fade up. Not done: a sliding ring across the coin packs (the selection ring is CSS `has-[:checked]`; moving it
  would change the card styling) and an expanding About text (the About tab is not collapsible).
- ANIM-8 (animations) **Round 3**: Search result rows and creator cards stagger in; Create series fades each step
  in (keyed by the step) and Manage series fades each tab's panel; comment threads and lists fade up, and a comment
  you post slides in; the receipt timeline steps appear one after another; Settings cards fade up; the creator
  and earnings chart columns rise and fade in (Animate UI has no bar-growth effect, so the bar heights themselves do
  not animate); the end-of-episode section and the 404 / error hero fade in. Not done: `AutoHeight` on Create series (the card keeps its fixed footer) and on Settings (the quiet-hours
  reveal is on the Notifications page and its focus rings would be clipped), and a sliding underline on the
  hand-built Manage series tabs.
- ANIM-9 (animations) **Reader Stars background**: `src/components/pr/stars-background.tsx` is new and is not in the
  V2.1 design pack. Check it against `design/screens` before launch. It is hand-written with the installed `motion`
  library, because `@animate-ui/react` has no Stars background (only github-stars). It shows only on the dark comic
  reader background and the dark novel theme. Stars use the foreground colour at 60% (comic) and the reader text colour
  at 25% (novel), so only existing tokens are used. The drift is 80 s and the parallax is 0.02, gentler than the
  Animate UI defaults. With reduced motion the stars stay still. Known nit: in the novel reader the star field
  remounts when the skeleton swaps to the loaded page. Open item (not caused by this): the novel reader already
  overflows horizontally by about 4 px at 320 px.
- ANIM-10 (animations) **Round 4**: Genres (header, genre chips, banner and grid cards), the creator profile (header,
  series and update cards), Help (hero and topic cards), the receipt (card and status icon), Join (hero and the three
  sections), the full comments page header, the alert settings rows on Notifications and the Upload episode form and
  preview panel fade up. Upload episode needs no steps, so only its two columns fade in; its sticky action bar still
  sticks once the entrance has finished.
- ANIM-11 (animations) **Round 5 (rest of the app)**: Admin (the shared `AdminHead`, `AdminCard`, queue rows, the
  "all done" card, list rows on Users / Content / Orders / Audit, and every `StatCard`) fades up in short steps; the
  Admin side menu has a sliding `Highlight` pill (the shell stays mounted between pages, so it can slide), with no
  count-up on Admin numbers. Also: Series unavailable (same hero fade as the error pages), the Fast Pass lock card,
  the creator gate, the novel end-of-chapter section, the purchase history card, the Help contact card and the site
  footer. Offline, Maintenance and Coming soon already animate through the shared error hero.
- ANIM-12 (animations) **Left still on purpose**: the comic panels and the novel text (fading panels in while
  scrolling would leave blank gaps and text that fades in is harder to read); the legal page's draft-template
  warning ("have a lawyer review") and its long text sections (anchor links jump to them; only the summary box and
  the footer card animate); the creator nav (each page renders its own copy, so it remounts on every navigation and
  a slide could never play); the home hero (it holds the LCP image); `/dev/foundations`.
- ANIM-13 (animations) **All tabs slide**: tabs built on `ui/tabs.tsx` or Radix (Library, Notifications, Creator
  profile, Series page) already used Animate UI Tabs. The hand-built tab lists (Log in / Sign up, Manage series,
  the Home day tabs, and the shared `TabsBar` that Search and Rankings use) and the `Segmented` pill toggle (about 11
  places) keep their markup, ARIA and arrow-key handling and now get a sliding indicator from Animate UI `Highlight`
  through `src/components/ui/sliding-tabs.tsx` (`SlidingTabs` + `SlidingTab`; each tab's slot is `role="none"`, so
  `role="tab"` stays a direct child of the tablist in the accessibility tree). The tab buttons no longer paint the
  selected look themselves, only the selected text colour. The Vue (Reka UI) Tabs page is not used: this is a React
  project. Not tabs, so unchanged: the genre chips, the Home spotlight pager dots and the Admin side menu (it has its
  own pill, ANIM-11).
- ANIM-14 (animations) **Selects**: all selects now use a hand-written shadcn-style wrapper,
  `src/components/ui/select.tsx`, on the Animate UI radix Select primitive. No native `<select>` is left. The V2.1
  design pack drew native selects, so check against `design/screens` before launch. `NativeSelect`
  (`settings-ui.tsx`) keeps its name and props (`value`, `onChange(e.target.value)`, `<option>` children). An empty
  value is mapped to an internal `"__pr-empty__"` sentinel, and the hidden native select would submit that sentinel,
  so don't read these fields from native `FormData`. The list opens below or above the trigger (popper), its minimum
  width is the trigger width, and it uses `z-[60]` to sit above dialogs and sheets (not a design token). Auto-width
  selects size to the longest option through hidden stacked labels. The Admin Filter now shows the shared lucide
  chevron instead of the native arrow. Birth year (signup) and Help topic use react-hook-form `Controller`. Tests use
  `src/test/select.ts`, and e2e uses `selectOption` in `e2e/helpers.ts`. Not verified: the select edits in
  `e2e/real.spec.ts` (they need the backend on :8080) and the Admin Filter in the browser (demo mode shows "needs the
  real API").
- ANIM-15 (animations) **Particles burst**: not in the design pack (like ANIM-4), so check against `design/screens`
  before launch. Animate UI's Particles primitive (`@animate-ui/react/primitives/effects/particles`, installed and
  approved in ANIM-1) is wrapped in `src/components/pr/particle-burst.tsx`: `useBurstOnPress(on)` returns
  `[burst, arm]`, plus `ParticleBurst` and `SuccessBurst`. Test: `particle-burst.test.tsx`. The request was "also use
  this animation", read as "add the burst", so existing animations stay (the comment Like's `Effect` pop still plays
  and gains the burst). The press burst plays only when a toggle is switched ON by a real press: never on page load,
  when state loads from localStorage or the query, when switching off, or on a logged-out press that only opens the
  log-in prompt (`arm()` lapses after 1.5 s). It has 8 dots, `size-1`, radius 20, 0.6 s. The success burst plays once
  on mount: 10 dots, `size-2`, radius 40 (32 on the Help badge), 0.25 s delay (the same numbers as the checkout
  success check, which now uses `SuccessBurst`). Press bursts: comment Like (threads, replies, reader list),
  end-of-episode Like and Subscribe, novel-end Like and Bookmark, Subscribe (series hero, home spotlight, list rows
  in Rankings, Genres and Search), Follow creator (series sidebar, creator profile, search results), and "Add" on the
  welcome Done step. Success bursts: auth done, welcome done, Help contact sent, checkout. Heart likes use
  `bg-destructive`, everything else `bg-primary`; no new colours, strings or packages. Left out on purpose: Series
  unavailable (it only has "Remove from library", no switch-on toggle), the receipt "Paid" icon (a record page
  reopened from history), the unlock dialog (it closes and a toast confirms), the header coin chip (SlidingNumber),
  Admin (ANIM-4, ANIM-11), comic panels and novel text (ANIM-12) and rating (the app has none). Behaviour: the burst
  plays straight away because state updates optimistically; a failed real-mode save flips the state back after the
  burst has played. The dots are `aria-hidden` and `pointer-events-none`, skipped under reduced motion, and stay
  mounted at opacity 0 after playing. The nodes are `div`s inside a `span` inside a `button` (invalid content model;
  browsers accept it; checkout did the same before). Unit tests: `setup.tsx` turns motion off (ANIM-5), so the dots
  mount in their final state and tests count `[data-particle]`.
  Open items found by QA, not caused by ANIM-15: at 320 px `/creators/owen-blake` already overflows horizontally by
  7 px (the Block button), and the "Following" label makes it 27 px after pressing Follow; `/novel/ink-witch/1`
  "Next chapter" overflows by 4 px. Both break the "no horizontal scroll from 320 px" rule and need a layout fix
  (for example let the Follow/Block row wrap). Also, `signup-view.test.tsx` can hit the 5 s per-test timeout under
  parallel load (it passes alone); this is unrelated.
- ANIM-16 (animations) **Icon fixes**: follow-up to ANIM-15.
  Icons with no same-glyph equivalent in the registry stay on lucide-react (foundations §6): Coins, Shield, Laptop,
  SearchX, Inbox, Languages, ReceiptText, ShieldAlert, Loader2 (spinner), PenLine, Book and Library. They do not
  animate on hover. Same-glyph renames are kept: CircleAlert (alert-circle), House (home), CircleCheck, TriangleAlert
  and Ellipsis (more-horizontal). The 9 unused registry icon files (airplay, archive, book-text, file-text,
  library-big, loader, octagon-alert, pencil-line, wallet) were deleted.
  The phone tab bar is back to the full-width sticky bar of spec §0 and foundations (border-t, 11 px labels always
  shown, 20 px icons). The floating pill with labels that fold away on scroll was dropped. The animated House, Search,
  BookOpen and User icons and the Highlight pill are kept; Coins is lucide.
  Performance: hover animation is opt-in on `Button` through `animateIcon` (default off). 9 state-page CTAs use it
  (not-found, route-error, offline, maintenance, coming-soon, series-unavailable). `AnimateIcon` creates a motion
  animation controller and two IntersectionObservers per instance, so it was removed from repeated items: series,
  continue and pack cards, Chip, welcome genre cards, episode-list popover rows, dropdown menu items, recent-search
  chips and the coin chip. It stays on single elements (header, tab bar, footer, toolbars, help, legal, create and
  upload series, state pages). Consequence: menu items, chips and cards do not animate their icon on hover. This needs
  sign-off from the design owner.
  Open question: the animated icons and the particle burst are not in the design pack (like ANIM-4), so check against
  `design/screens` before launch.
- ANIM-17 (animations) **Icons: roots and the 11 new icons**: request "check all icons and add the animation". No
  checklist task.
  The 66 icon wrappers in `src/components/animate-ui/icons/` no longer set `animateOnHover` by default. It made every
  icon its own `AnimateIcon` root with 2 IntersectionObservers (about 290 instances) and a second root inside
  `Button animateIcon`. An icon with no parent trigger is now static; an icon under a parent trigger shares its
  controls. This replaces the ANIM-16 note that the per-icon hover was removed for performance (it had not taken
  effect).
  11 new hand-written animated icons: coins, pen-line, inbox, shield, library, shield-alert, laptop, book, languages,
  search-x, receipt-text. The glyphs are copied verbatim from lucide-react 1.69 (shield-alert from
  `shield-exclamation-point`). The motions are our own choice, because the design pack has no icon motions. This
  reverses the ANIM-16 decision to keep these on lucide. Loader2 and the Check in `ui/checkbox`, `ui/dropdown-menu`
  and `ui/select` stay lucide. The ANIM-15 open question stays open for the design owner.
- ANIM-18 (animations) **Icons: triggers**: one trigger per interactive control (`Button animateIcon`, or `AnimateIcon`
  with `asChild` and `animateOnHover`). The header bell `Button` has `animateIcon`. One trigger per card or row for
  series-card, continue-card, episode-row and the notification rows (owner decision); hovering a series card also
  plays its size-3 likes heart. Static on purpose: dropdown and command menu items, chips, per-item rows in long lists
  (creator comment rows, manage-series per-episode buttons, upload-episode per-image buttons, admin-payments rows),
  the comment Like (it has its own `Effect`), Loader2, toast icons, size-3 and size-3.5 inline meta icons, the logo,
  social marks, KHQR and illustrations. The EmptyState, ErrorState and StateBox icon tiles play once when they come
  into view (`animateOnView`).
- ANIM-19 (animations) **Icons: phone, keyboard, reduced motion**: on the phone the bottom tab bar icons animate on
  tap (`animateOnTap` with `completeOnStop`); everything else is hover only. Keyboard focus does not play card or row
  animations (`AnimateIcon` reacts to hover and tap only, as before). `prefers-reduced-motion` is handled by the
  library (`ReducedMotionConfig`): icons jump to the final state once, with no animation.
  Open: the card and row triggers on lists that can exceed 20 items (the episode list, the notification inbox with
  "load more") were kept because the owner named them. Revisit if scroll performance on low-end phones suffers.
- V2-83 (V21-08) **Mature content and public library are saved only**: the two switches reach the account
  (`privacy.mature`, `privacy.publicLibrary`) but nothing reads them yet. No mature series is hidden and there is no
  public library page. Both are later tasks.
- V2-84 (V21-08) **Older API answers**: if a `/me/settings` answer has no `comics` or `privacy`, the website leaves the
  local values alone and sends nothing. If a PATCH answer lacks a group, the cached group is treated as holding the
  values just sent, so the same change is not saved again and again (an API like that never stores them).
- V2-85 (V21-08) **Google and Facebook toggles stay local**: they mean linked sign-in providers, not a setting. They
  stay in the store until a task "real account linking".
- V2-86 (V21-08) **Region list**: `KH`, `TH`, `VN`, `OTHER` (`REGIONS` in `src/lib/store.ts`; the Settings select has the
  same four). A stored region outside this list is never sent to the API. The API refuses other values with 400
  `malformed_request`.
- V2-87 (V21-08) **E2E test 4 and the seed dates**: `e2e/real.spec.ts` test 4 picks the last locked Fast Pass episode
  instead of "Episode 66". The seed's glass-compass Fast Pass dates are fixed (episodes 66, 67 and 68 turn free on
  2026-11-12, -19 and -26). From 2026-11-26 no episode is locked, so test 4 fails then; the seed dates must become
  relative to today first.
- V2-88 (F-dark) **Site follows the Settings theme** (owner decision 2026-11-13). This overrides design/foundations.md
  line 4 "Light theme only"; design/ is not edited. Settings > Reading > Theme (light / dark / system) now sets the theme
  of the whole site, not only the reader. It is applied when the user presses Save changes. The default stays "system".
  The control stays in the Reading card, with a new hint `themeHint`. This replaces V2-12 and the theme part of V2-68.
  - Dark values come from the existing `.dark` block in `src/app/globals.css`. The wordmark's "Reader" uses
    `--brand-ink` `#4ade80` in dark.
  - New tokens (light values equal the old prototype hex, so light mode looks the same): `subtle`, `soft-foreground`,
    `strong-foreground`, `border-strong` (dark `#71717a`), `border-hover`, `track`, `brand-line`, `brand-wash-from` /
    `brand-wash-to`, `info-soft` / `info-ink`, and `--shine`.
  - First paint: the script `themeInitScript` in the root layout (`src/app/[locale]/layout.tsx`) sets the class
    before React loads, so there is no flash. It is rendered by the Client Component `ThemeScript`
    (`src/components/layout/theme-script.tsx`): the server HTML has it as `text/javascript` (runs before paint), and
    a copy the client creates (en/km switch, 404) is inert `text/plain`, so React logs no "Encountered a script tag"
    error. Pattern from the Next 16 guide "Preventing flash before hydration".
  - Stay light in dark mode: QR codes, comic panels, surface heroes and bars, the SVG error illustrations and their
    white frames, genre tiles and the genres banner (a fixed light tile), the phone mock in the upload preview, and
    global-error. The novel sepia / light and the comic light background keep their own colours on a dark site
    (`LIGHT_BASE` / `DARK_STEPS` in `reader-theme.ts`).
  - The settings save bar inverts in dark.
  - Khmer for `theme` ("រចនាប័ទ្ម") and `themeHint` is a draft and needs native review (T44).
  - The error illustrations (`error-art.tsx`, `LockedBookArt`) are now drawn with `--art-*` variables (light values equal the old hex)
    inside a `bg-card` frame, so they follow the theme. The dark art colours are my own choice: the design pack has no dark
    version of them. `global-error` stays light.
- V2-89 (F-quality) **Manage series tabs**: the tab bar now uses the shared `LineTabs` (`idBase` "mg"). Two visible
  differences: the Episodes tab count shows Khmer digits in km (through `<Num>`, as V2-67 says for tab counts), and the
  tab's focus ring no longer has the 2 px rounded top corners.
- V2-90 (F-quality) **Series unavailable language pills**: this page has no prototype. Its English / ខ្មែរ pills are
  now `LangPills` (`src/components/layout/language-switch.tsx`, shared with the error pages and the auth card), which
  follow the Error page's `.er-langs` pattern: Khmer font on ខ្មែរ, hover colour, focus-ring offset and `shrink-0`.
  `useSwitchLocale()` in the same file does the switch.
- V2-91 (F-quality) **Unused message keys**: `reader.trendingNow` and `reader.mostPopular` (en + km, in
  `src/messages/en/reader.json` and `src/messages/km/reader.json`) have no user now. Their only user,
  `reader-discover.tsx`, was already dead code and is deleted. The keys are left in place.
- V2-92 (F-quality) **Open after the quality pass** (found, not done; waiting for the owner's decision):
  - `Segmented` and `PillGroup` are still two components, and the radiogroups have no arrow-key handling.
  - Latin digits in km on the earnings chart and table, the creator profile stats, the creator filter counts and the
    upload panel index. Converting them conflicts with ANIM-3 (the count-up prints Latin digits only).
  - No caller: `revalidateCatalogTags` (`src/lib/actions/revalidate.ts`) and five fetchers in `src/lib/api/server.ts`.
  - `MAX_EPISODE_BYTES` (`src/lib/use-panel-uploads.ts`) is not checked in the browser.
  - `embla-carousel-react` is only used by `src/components/ui/carousel.tsx`, which nothing imports.
  - Possible performance tasks later: per-route next-intl message namespaces, and keeping `demo-data.json` out of the
    real-mode bundles.
- V2-93 (F-novel-comments) **Comments at the end of a novel chapter**: not in the design pack (spec §4, the Novel
  prototype and screens 04-* show no comments); added on the owner's request. It replaces the "no comments block" part
  of V2-39. A chapter now ends with the comic reader's top-comments card (shared component
  `src/components/pr/top-comments.tsx`): same thread `slug:n`, the reader's own new comments first, then the 3 most
  liked (V2-38), Report and Block, and "See all" to `/series/[slug]/comments?ep=n`. It comes last, after "Report this
  chapter", in the reader theme's card colours (`text-reader-text`; no new colours). The header count uses the comic
  estimate (`episodeCommentCount`, 2.55 % of the likes). In real mode the comments switch (`commentsEnabled`) applies
  as on the comic end card. The reading-progress bar now reaches 100 % at the bottom of the comments, while
  "finished" still triggers when the end card scrolls into view.
- V2-94 (F-no-auto-next) **No auto-open of the next episode**: removed on the owner's request (spec §3 "Settings
  panel" and "End of episode" had a 5 s "Next episode in Ns · Cancel" countdown and an "Open next episode
  automatically" switch). The countdown, both switches (reader gear panel and /settings) and their en + km keys are
  gone; the end of an episode now waits for "Read next". `settings.autoNext` stays in the store and in the
  `/me/settings` sync (`comics.autoNext`) because it is part of the API contract; nothing reads it any more.
- V2-95 (P6-03) **Key-flow e2e suite, test choices**: the admin screens in flows 3 and 4 use a 1280x900 window in
  the project's browser (the admin shell is desktop only). Flow 3 uses three accounts. Flow 4 uses the full wizard UI
  with a real cover upload and a Telegram handle, so "contact" is pre-ticked; "creator fixes" is the Mark fixed
  button, and the series is unpublished at the end. Accounts outside flow 1 sign up through the API. Flow 5 checks
  four extra pages after the language switch (English URLs redirect to `/km/...`). Flow 6 buys the 10 pack with the
  simulator and opens the receipt from the purchase history. The nightly run is at 03:00 ICT (cron `0 20 * * *`).
- V2-96 (P6-03) **Key-flow e2e suite, how it runs**: it needs the real backend; `playwright.config.ts` skips
  `**/*.real.spec.ts`, so the demo suite keeps its 68 tests and `ci.yml` is unchanged. Env: `E2E_BASE_URL`,
  `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` (the staging admin signs in through Node fetch so the password never
  reaches a trace; session `remember:false`, signed out after each test; the access JWT lasts up to 15 min),
  `E2E_PAYMENT=simulator|sandbox`, `E2E_EMAIL_CODE` (default 123456). Locally the helpers grant admin with psql and
  clear Redis `phumreader:rl:signup:*`. Real-mode e2e runs and builds must not overlap (shared `.next` and
  `test-results`); rebuild `.next` for demo before serving it to the demo suite. The suite does not delete the
  accounts it creates.
- V2-97 (P6-03) **Open before staging can run the flows**: (a) the simulator on staging needs a backend switch
  (allowed on staging, never in prod); not built. (b) The sign-up limit is 10 per IP per hour but one run makes about
  21 sign-ups (7 per device): staging needs a higher limit or an allow-listed runner. (c) Flow 4 needs image storage
  on staging (R2 with CORS; the free setup has none). (d) The Vercel `/api` rewrite with cookie domain and CSRF is
  untried with this suite. App findings, not fixed: a guest `POST /api/v1/auth/refresh` 401 never finishes in the
  browser, so guests never reach `networkidle`; genres picked in the Welcome setup can be lost on a full reload within
  about a second (`welcome-flow.tsx` `finish()` saves in the background); flow 2 and `real.spec.ts` test 4 stop
  working on 2026-11-26 because every coin-locked seed episode of glass-compass is Fast Pass with a fixed free date
  (seed dates should become relative to today).
- V2-98 (T47) **Overlay `gapAfter`**: the space after a panel is in px at an 800 px wide strip (it scales with the
  strip). It applies in scroll mode only; page mode ignores it.
- V2-99 (T47) **Overlay look and fonts**: shape sizing and the CSS follow the km_tool viewer. The bubble colours are
  content styling outside the design tokens (the owner approved this). The fonts Koulen, Battambang and Fasthand
  come through `next/font/google` (approved) and are loaded only by the overlay module
  (`src/components/pr/panel-overlay.tsx`), with Kantumruy as the fallback.
- V2-100 (T47) **Overlay for screen readers**: the reading order is bubbles, then env text, then SFX. `lang="km"` is
  set when the text has Khmer characters. Character names get no-break spaces in all text.
- V2-101 (T47) **What the import reads from `META`**: `META.title` fills the title only when the title is empty.
  `footer`, `editable` and `episodeTag` are ignored.
- V2-102 (T47) **Import checks**: a missing panel file blocks the import; extra files are ignored. A bubble with an
  unknown shape becomes a plain bubble. Only the shapes an episode uses are stored. Shape ids are strings.
- V2-103 (T47) **Import defaults**: a missing env or SFX size becomes 5 (like the viewer); a missing bubble type
  becomes dialogue; `x` and `y` default to 50, `w` to 100, `rot` to 0 and `gapAfter` to 0. A value out of range makes
  the import fail as invalid.
- V2-104 (T47) **Thought and narration bubbles**: thought bubbles get dots only (no tail); narration has no tail.
- V2-105 (T47, V21-09) **Import limits**: HTML 3 MB, 100 panels, images 200 MB in total, overlay 512 KB. Bubble, env
  and SFX text at most 400 characters; shape `w` and `h` at most 10000. `bubbleSize` is required in the API; the
  frontend sends 3.4 when the file has none.
- V2-106 (T47) **Demo mode**: the overlay is not saved. It shows in the upload phone preview and in the "Preview full
  episode" sheet only (the owner's decision).
- V2-107 (T47, V21-09) **Saving replaces the overlay**: a `PUT` without `overlay` deletes it. Manage series'
  `saveEpisode` sends again the overlay it fetched, so a rename does not lose it.
- V2-108 (T47) **Khmer text of the import dialog**: the km translations of the `episodeForm.import*` keys are a draft
  for the T44 native review.
- V2-109 (T47) **First CSS module**: `next.config.ts`: the Turbopack `*.css` rule now excludes `.module.css`
  (`panel-overlay.module.css` is the first CSS module). Known gap, not fixed: `clear` and `remove` in
  `use-panel-uploads` do not revoke blob previews; only `importPanels` and unmount do.
- V2-110 (no task ID) **Demo mode removed**: the real API is the only mode. Removed: `src/lib/demo-api.ts`,
  `src/lib/demo-flags.ts`, `NEXT_PUBLIC_DEMO`, the `?demo=empty|error|slow` flags, the demo logins, the code-based
  password reset, the local 3-try sign-in lock, `/demo/crash`, the creator dashboard's sample comments, the Settings
  download-request simulation, the offline "simulate back online" button and the search demo filter. The rules
  that depended on demo accounts or flags are superseded: V2-10 (demo roles), V2-23 (`?demo=unavailable`), the
  code reset and 3-try lock parts of V2-33 and V2-34, and V2-63 (the flag checks). The rest of those entries still
  applies. Kept: `src/data/` and `design/demo-data.json` (the backend seed reads it), the covers and panels, the
  local store for the V2.1 features the API lacks, the backend `DemoSeeder`, and the pinned "today" date. The store
  version is 4: it drops the persisted accounts and `payoutSet`. Empty, error and slow states are covered by Vitest
  and MSW (for example `src/components/pr/home-series-states.test.tsx`), not by the flags.
- V2-111 (no task ID) **CI and e2e after demo mode**: `.github/workflows/ci.yml` runs no Playwright (no backend or
  Docker there): lint, typecheck, `npm test`, `api:check` and the build for the website, and `./gradlew check` for the
  API. The nightly key flows (`e2e-nightly.yml`) are unchanged and run only when `STAGING_URL` is set.
  `npm run test:e2e` and `npm run test:e2e:real` are the same real-mode `playwright test` (the backend on :8080 must run
  with `PAYMENTS_SIMULATOR=true` and `PAYWAY_HOSTED_CHECKOUT=false`). `playwright.real.config.ts` is removed.
  Coverage lost: `e2e/states.spec.ts`, `e2e/flows.spec.ts` and `e2e/admin-flows.spec.ts` are removed, the mobile
  Pixel 5 project is removed, and the manage-series test that hides and shows a comic episode is gone with them, not
  replaced. Not verified after this change: `e2e/real.spec.ts` test 4 and key flows 2 and 6 in
  `e2e/key-flows.real.spec.ts`, because the local backend ran with `PAYMENTS_SIMULATOR=false`.
- V2-112 (no task ID) **Glass Compass dates in the seed**: `src/data/demo-data.json` gives the Fast Pass episodes free
  dates of Nov 12, Nov 19 and Nov 26, 2026. As of 2026-11-29 all three have passed, and the API uses the real clock,
  so any e2e precondition that needs those episodes to be locked no longer holds. Check it before the next run.
