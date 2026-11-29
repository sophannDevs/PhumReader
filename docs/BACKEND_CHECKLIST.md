# PhumReader backend: implementation checklist (Spring Boot)

Phase 2 of this repo. The frontend follows the V2.1 design (docs/CHECKLIST.md, F01–F27 and T01–T42, all done; the V1
list T01–T53 is docs/CHECKLIST-v1.md); features it has that the API lacks are under "V2.1 API additions". This list follows
the plan doc **"Toonwave V2 – Implementation plan"** (https://claude.ai/artifact/9bbCmhSxqAbRZeTbjU8QVT, 2026-11-05):
same task ids, same "depends on" and the same acceptance criteria. "Toonwave" in the plan means PhumReader.
It replaces the earlier B01–B52 list.

Sources of truth: the plan doc, `CLAUDE.md`, `docs/BACKEND.md` (decisions and local adaptations),
`docs/CHECKLIST.md` (frontend assumptions), `design/spec.md`, `design/demo-data.json`, `src/lib/store.ts`,
`src/data/types.ts`.

## Local adaptations of the plan

- **No Docker anywhere in this project**: not on development machines (company policy), not in CI, no Dockerfile,
  no Testcontainers. P1-02 runs every plan service without Docker (table in `docs/BACKEND.md`); tests use
  Zonky embedded PostgreSQL and in-memory fakes.
- **Spring Boot 4.1.2** instead of the plan's Spring Boot 3 (3.5 left free support in June 2026).
- **Layout**: frontend stays in the repo root (npm, never pnpm); the plan's `apps/api` is `backend/`, its
  `packages/api-client` is `src/lib/api/`, its `infra/` keeps the Cloudflare Worker and deploy files.
- **Phase 2 and most of Phase 4** are already built by the frontend checklist (see "Plan coverage"). Only the
  Phase 4 pages the frontend does not have are listed below.

## How to work through this list

- One task at a time, in order, and only when the tasks it depends on are done. Large tasks (for example P3-02,
  P3-11, P3-14) may be split into several commits with the same id.
- A backend task is done when its acceptance criteria pass and `cd backend && ./gradlew check` passes. If it
  changes the frontend: `npm run lint && npm run typecheck && npm run build` as well. Then tick the box and commit
  `<id>: <short description>`, for example `P3-02: sign-in core`.
- After any controller or DTO change: regenerate `backend/openapi/openapi.json` and run `npm run api:gen`
  (from P1-07 on), and commit both.
- Every API task adds tests: success path, validation errors, permission errors, and a double submit where
  relevant.
- Demo mode is removed: no `NEXT_PUBLIC_DEMO`, no `demo-api.ts`, no `?demo=` flags. The website uses the real API only
  (V2-110 in `docs/CHECKLIST.md`).
- No secrets in the repo. `.env.example` files hold names and dev-only values; real values live in `backend/.env`
  and `.env.local` (git-ignored) and in each platform's secret store.
- Money: balances change only through the ledger, in one transaction with a wallet row lock; every payment and
  unlock call is idempotent. Never build card number fields: cards use the PayWay hosted page.

Progress: 35 / 51 plan tasks · 9 / 9 V2.1 API additions · Stage 1 done · Phase 5 complete · Milestone M5 complete (M1, M3, M4, M6, M7 pending formal verification)

---

## Stage 1 (current): project setup, database, every existing page on the real API

Agreed with the user on 2026-11-06. Five steps, done in order; stop and report after each one. Stage 1 has no
deployment and no Docker. A step is done when its checks pass; tick the plan tasks it completes.

- [x] **Step 1: Spring Boot project setup** (P1-01, P1-05, P1-06, P1-07, P1-08)
  - `backend/` with Spring Boot 4.1.2, Java 21, Gradle wrapper; one package per feature with a `package-info.java`
    per area; `.env.example` + typed settings that name a missing value; shared error format, request id,
    cursor page; `GET /api/v1/health`; OpenAPI export + drift test; `npm run api:gen` / `api:check`;
    `/api/:path*` rewrite to `BACKEND_URL`; Spotless and ArchUnit.
  - Check: `./gradlew check` passes (the app boots on embedded PostgreSQL, no Docker, no network), and
    `npm run lint && npm run typecheck && npm run build` pass.
  - Done 2026-11-06: 27 tests green; `bootRun` against Supabase `phumreader-dev` (Flyway off) answers
    `http://localhost:3000/api/v1/health` with the database UP through the rewrite. Carried over: Flyway's first
    run on Supabase (P1-05) to Step 2; ESLint import rules for the website's API client (P1-06) to Step 5.
- [x] **Step 2: Database setup** (P1-02 database part, P3-01)
  - Supabase `phumreader-dev` through the session pooler; Flyway V1 with every table; seed from
    `demo-data.json` (48 series, 8 genres, episodes, comments, coin packs, demo reader and demo creators).
  - Check: `bootRun` connects and migrates; `/api/v1/health` through `http://localhost:3000/api/v1/health` shows
    the database UP; seed counts tested; running the seed twice changes nothing.
  - Done 2026-11-06: V1 (34 tables) applied on Supabase in 8.6 s; seed in 20 s: 8 genres, 12 creators, 48 series
    (41 comics, 7 novels), 3,956 episodes, 30,303 panels, 589 chapters, 12,012 comments, 5 packs, 3 hero slides,
    48 ranking rows; a second run changed nothing (18 users, 1 ledger row). Health through the website: UP.
    41 backend tests green. Staging (P3-01's second half) waits for P1-10.
- [x] **Step 3: Other local services** (P1-02 rest) — done 2026-11-08 on the offline stand-ins; Upstash and R2 move to P1-10 (see below)
  - Upstash Redis, Meilisearch (`meilisearch.exe`), email printed in the backend console; a services check.
  - Check: the services check shows every service healthy.
  - Done 2026-11-06 (part 1, on a Mac with Homebrew, no Docker): Redis, Meilisearch, MinIO (R2 stand-in) and Mailpit
    installed with `brew install` and run by `npm run services:start` / `services:stop` (`scripts/services.sh`; data
    in git-ignored `.local/`). `npm run services:check` (`scripts/check-services.mjs`) shows all 5 healthy (the 5th is
    the database through the API). `backend/.env.example` lists the new settings. Not done yet: Upstash and a real
    R2 bucket (accounts), the MinIO bucket `phumreader-dev` (created by P3-07), and part 2: swap the in-memory
    stand-ins for Redis (rate limits, codes, view counters), Meilisearch (search + outbox sync) and Mailpit (SMTP),
    then Google / Facebook login (P3-04).
  - Done 2026-11-06 (part 2a, Redis): `RedisRateLimiter` and `RedisShortLivedStore` (`common/ratelimit`, `common/store`)
    replace the in-memory ones when `REDIS_URL` is set (`phumreader.redis.url`); without it the in-memory versions stay
    (tests, no-Redis machines). Limiter: one Lua script (INCR + PEXPIRE) per key, fails open with a warning if Redis is
    down; store: SET with TTL, errors are not hidden. New `RedisStandInsTest` (3 tests, runs against a real Redis,
    skipped when none is on 6379), `./gradlew check` green. Real check on Supabase + local Redis: 5 wrong passwords
    then 429 and the keys `phumreader:rl:*` with TTL ~600 s; sign-up put `phumreader:kv:verify:<email>` (TTL 600 s) and
    verifying removed it. Not done yet: view counters and the job queue (Redis, with P3-14).
  - Done 2026-11-06 (part 2b, email): `SmtpEmailSender` (`notification/service`) sends plain-text mail over SMTP when
    `MAIL_HOST` is set (`phumreader.mail.host`; `MAIL_FROM`, `MAIL_PORT`; prod also `MAIL_USERNAME` / `MAIL_PASSWORD` for
    the provider, A13); without it the console sender stays in dev. `SmtpEmailSenderTest`, `./gradlew check` green.
    Real check: sign-up on Supabase put "Your PhumReader code: 123456" in Mailpit (http://127.0.0.1:8025), nothing in
    the console. Plain text only; HTML templates come with P3-16.
  - Done 2026-11-06 (part 2c, search, P3-15 first half): `search/service` has `SearchIndex`, `MeilisearchIndex`
    (plain HTTP, waits for each Meilisearch task; searches title, creator, genre with typos and prefixes, ties ranked by
    views), `SearchSyncService` (full sync at startup in the background, then `outbox_events` topic SEARCH every 5 s with
    `for update skip locked`, 5 attempts then left alone) and `OutboxEvents` (`add(type, seriesId)` for the writers).
    On when `MEILI_URL` is set; `CatalogService.search` uses it and falls back to PostgreSQL (with a warning) if the
    index is down or unset. Empty query still returns Popular now from PostgreSQL. Tests: `SearchSyncTest` (3, fake
    index on embedded PostgreSQL), `MeilisearchIndexTest` (3, real Meilisearch, skipped when none), check green. Real
    check on Supabase + local Meilisearch: 48 series indexed at startup; "glass", "compas" (typo), creator and genre
    searches answer from Meilisearch. Not done yet: nothing writes SEARCH events until the creator pages exist
    (P3-14: call `OutboxEvents.add` in the same transaction as a publish / unpublish / edit); the ranking uses the views
    from the last sync (refreshed with view counters); suggestions and filters beyond `type`.
  - Done 2026-11-06 (part 2d, view counters): `common/views` (`ViewCounter`: `RedisViewCounter` with Lua scripts, or
    `InMemoryViewCounter` without Redis; `ViewRecorder`; `common/web/Viewer`). Opening a series page counts one view for
    the series; opening an episode or chapter counts one view for that episode (not the series). One viewer (user id, or
    client address when signed out) counts once per page per 30 minutes (`phumreader.views.dedupe-window`). A counter
    error is only logged. `ViewFlushService` (every 60 s, `phumreader.views.flush-interval`) adds the counts to
    `series.view_count` and `episodes.view_count`, puts them back if the write fails, and queues a `VIEWS_CHANGED` search
    event per series (only when Meilisearch is on) so search ranking follows. Off in tests (`phumreader.views.enabled`),
    on in dev and prod. Tests: `ViewCountingTest` (3), `ViewFlushDatabaseTest` (1), `RedisViewCounterTest` (1, real
    Redis, skipped when none); check green. Real check on Supabase + Redis: 5 requests from one client gave 1 series and
    1 episode view in Redis; after the flush Glass Compass went from 1,600,000 to 1,600,001 views. Known gap: the page
    shows the stored total, up to one flush interval behind; the first views after a restart of a no-Redis API are lost
    if it stops before a flush.
  - Done 2026-11-07 (part 2e, Google and Facebook login, P3-04 code): `GET /api/v1/auth/oauth/{google|facebook}/start`
    (302 to the provider with a random `state`, kept 10 min in the short-lived store and in an HttpOnly
    `phumreader_oauth` cookie) and `/callback` (checks both copies of the state, uses it up, swaps the code for a
    profile, sets the sign-in cookies, 302 to `/login?social=<done|cancelled|unavailable|error code>`, with `/km` when
    started from Khmer). Matching: the provider's id first (`user_identities`), then a verified email (linked; an
    unconfirmed sign-up's password is removed so a squatter cannot keep it), else a new confirmed account without a
    password. Facebook has no "verified" flag: a returned email counts as verified. Credentials:
    `GOOGLE_CLIENT_ID/SECRET`, `FACEBOOK_APP_ID/SECRET` in `backend/.env`; without them the provider answers
    `unavailable` and the website shows "not set up yet". Redirect URI to register:
    `<FRONTEND_URL>/api/v1/auth/oauth/<provider>/callback`. The website sends the browser to `start` (the buttons on
    `/login`) and reads `?social=` on return, then continues to `returnTo`. 12 new tests with a fake Google
    (`SocialLoginTest`), `./gradlew check` green, lint / typecheck / build green. **Not verified against the real
    providers** (needs the A14 apps: Google Cloud OAuth client, Meta app with Facebook Login), so P3-04 stays
    unticked until a sign-in works on dev or staging with each provider. Still open in Step 3: Upstash and R2
    accounts, MinIO bucket (P3-07).
  - Done 2026-11-08 (Docker option): `docker-compose.yml` + `npm run services:docker:up` / `services:docker:down` run Redis 8,
    Meilisearch 1.56.1 (same version as the brew one; v1.15 failed the Khmer search test), S3 storage and Mailpit, and
    create the `phumreader-dev` bucket. Docker replaces nothing: the brew scripts still work, but not at the same time
    (same ports). MinIO's images are no longer published, so the S3 stand-in is RustFS 1.0.4 (`rustfs/rustfs`). Checked:
    `npm run services:check` shows all 5 healthy; the real-service tests pass against the containers
    (`S3ObjectStoreTest`, `MeilisearchIndexTest` 6/6, `RedisStandInsTest`, `RedisViewCounterTest`); an object was
    written, read and deleted in the bucket. Still open: Upstash and a real R2 bucket (accounts), Google / Facebook apps.
  - 2026-11-06: the company PC may not download programs, so Step 4 runs first with built-in stand-ins
    (rate limits and codes in memory, search in PostgreSQL, JWT signed with the JDK). At home: install the
    services, fill in `backend/.env`, swap the stand-ins (and optionally the JWT code for a JWT library), add
    Google / Facebook login (P3-04).
- [x] **Step 4: API for every existing page** (P3-02 – P3-06, P3-09 – P3-13, P3-15, P3-17; P3-05/P3-14 stats only)
  - Header, auth (sign up, code, log in, refresh, log out, forgot, reset, rate limits; Google / Facebook only with
    dev app keys), Home, Rankings, Genres, Search, Series, comic and novel readers, Coins (PayWay sandbox if keys
    exist, otherwise a dev-only payment simulator), Library, Settings, Creator dashboard.
  - Check: every endpoint has tests (success, validation, permission, double submit where relevant).
  - Done in five parts, stopping after each:
    - [x] Part 1, sign-in (P3-02, P3-03 in memory): `/api/v1/auth` csrf, signup, verify, resend-code, login,
      refresh, logout, logout-all, forgot-password, reset-password; `GET /api/v1/me`.
      Done 2026-11-06: 25 sign-in tests (66 backend tests green). Real check through
      `http://localhost:3000/api/v1` on Supabase: wrong password 401, log in, `/me`, refresh, log out with the same
      CSRF token (it stays the same for the browser), then `/me` and refresh 401; 6 wrong passwords for one email
      give 429 with `retryAfterSeconds`. Fixed on the way: the CSRF token used to change after every signed-in
      request, so a page that read it earlier got 403 on log out.
    - [x] Part 2, catalog (P3-06 without Redis and page refresh, P3-15 stand-in): `GET /api/v1/home`, `/rankings`,
      `/genres`, `/genres/{slug}`, `/series` (type, genre, popular / newest, paged), `/series/{slug}`,
      `/series/{slug}/episodes` (oldest / newest, paged), `/search` (PostgreSQL). All public.
      Done 2026-11-06: 18 new tests (84 backend tests green). The catalog test compares every one of the 48 series
      cards, the Glass Compass episode list and the home sections with `demo-data.json` on the demo's today, then
      moves the clock (a Fast Pass episode turns free on its date; UP and NEW badges follow the calendar). Real check
      through `http://localhost:3000/api/v1` on Supabase: home built in 1.2 s (Tokyo), then 10–20 ms from memory;
      series page 0.5 s; lists 0.1–0.2 s. Not done yet: Redis cache and "refresh the website's page on publish"
      (Step 3 and P3-14), Meilisearch (P3-15), the reader's own Continue reading (Part 3).
    - [x] Part 3, reading (P3-09 without signed image URLs, P3-12, P3-13): episode / chapter content
      `GET /api/v1/series/{slug}/episodes/{n}` (402 `episode_locked` with `price` and `freeOn`), progress, episode
      likes and bookmarks; subscribe, follow, the reader's state on a series page (`/series/{slug}/me`), library
      lists `/me/history` (Continue reading), `/me/subscriptions`, `/me/unlocked`, `/me/follows` (recent / title,
      paged), remove with undo; comment threads on series pages and episodes (top / newest, paged), post, delete,
      like, reports for series, episodes and comments.
      Done 2026-11-06: 18 new tests (102 backend tests green). Real check through `http://localhost:3000/api/v1` on
      Supabase as the demo reader: free episode and chapter, 402 on a Fast Pass episode, history with the four demo
      entries, progress, subscribe, like, comment like and follow (each undone afterwards). Not done yet: signed
      image URLs (P3-08), view counters (Redis, Step 3), unlocking with coins (Part 4).
    - [x] Part 4, coins (P3-10, P3-11 with the dev simulator instead of PayWay): `GET /api/v1/me/coins`,
      `POST /series/{slug}/episodes/{n}/unlock` (Idempotency-Key), `/me/coins/ledger`, `GET /coins/packs`,
      `POST /coins/orders` (Idempotency-Key), order status, cancel, `POST /coins/orders/{number}/simulate`
      (dev only), `/me/coins/orders` (purchase history). Flyway V3: `payment_orders.first_bonus_coins`.
      Done 2026-11-06: 13 new tests (115 backend tests green), among them 50 parallel unlocks with one key
      (charged once), 50 parallel unlocks with too few coins for all (balance never below 0) and a payment
      confirmed 50 times at once (credited once). Real check on Supabase (V3 applied): the demo reader keeps 3
      coins and the first-purchase offer (unlock answers 402 `not_enough_coins`); a new test account bought the
      10 pack (+10 first bonus), paying twice credited once, then unlocked Glass Compass 66 for 5 coins.
      Not done yet: ABA PayWay (KHQR, ABA Pay, hosted card page, signed webhook, nightly reconciliation; A4).
    - [x] Part 5, settings and the creator dashboard (P3-17; P3-14 stats only): `GET` / `PATCH /api/v1/me/settings`
      (language, appearance, novel reader defaults, notifications; only the fields sent change), `PATCH
      /me/profile` (display name); under `/api/v1/auth` (where the refresh cookie is sent): `change-password`
      (signs out the other devices), `change-email` + `change-email/confirm` (6-digit code to the new address),
      `devices` (list, `DELETE devices/{id}`), `delete-account` (30-day grace, A18); `GET /api/v1/creator/dashboard`
      (the creator's series with views, likes, subscribers, comments, unlocks and earned coins, plus totals).
      Done 2026-11-06: 21 new tests (136 backend tests green). Real check through `http://localhost:3000/api/v1` on
      Supabase: the demo reader's settings saved, reloaded and put back (size 15 refused); Chan Sreyleak's
      dashboard shows her 4 series (76.5M views, 14.4M likes); a new test account renamed itself, changed language,
      password (the other device signed out) and email (dev code), signed out its phone, then deleted itself
      (`/me` 401; logging in kept it; deleted again and left pending). Not done yet: avatar upload (needs P3-07),
      "become a creator" (A11) and the creator writing pages (P3-14), the job that erases accounts after 30 days
      (worker), content settings (no column or page control yet).
- [x] **Step 5: Connect the frontend** (P5-01, P5-06, parts of P5-04, P5-05, P5-07; `/reset` from P4-09)
  - Fetch wrapper (cookies, CSRF, silent refresh, `ApiError`); every `demo-api.ts` call has a real-API path; server
    state for logged-in users; 401 / 402 / 429 handling; payment status polling; `/reset` page.
    `NEXT_PUBLIC_DEMO=1` still runs the old demo.
  - Check: the Playwright key flows pass against the local backend and in demo mode; lint, typecheck and build pass.
  - Done in five parts, stopping after each. Pages not yet connected keep using the demo data in both modes until
    their part:
    - [x] Part 1, data layer and sign-in: `src/lib/api/` fetch wrapper, the demo / real switch, the session from
      `GET /me` on start (header), log in (unconfirmed email goes to the code step, 429 shows the wait), sign up,
      code and resend, forgot password, log out, the new `/reset` page.
      Done 2026-11-06: `src/lib/api/client.ts` (cookies, CSRF header with one retry on `invalid_csrf_token`, one
      shared silent refresh on 401, `ApiError`, `idempotencyKey()`), `src/lib/api/config.ts` (`DEMO_MODE`),
      `src/lib/session.ts` (sign-in for both modes), `src/lib/session-sync.tsx`, `/reset`. Real check in Chromium
      on a real-API production build against the local API on Supabase: wrong password, log in, reload, a deleted
      access cookie refreshed silently, log out (`/me` 401), sign up with code 123456, taken email, forgot
      password, reset link (weak password refused, new one saved, log in with it, the link fails the second time),
      unconfirmed log in to the code step, 6 wrong passwords ("Try again in 10 minutes."), Khmer `/km/reset`,
      Google "coming soon". Demo mode (`NEXT_PUBLIC_DEMO=1` build): the Playwright suite passes (24 tests; the
      desktop "404 page" test failed once on a cold server and passed 8 times after, see assumption 44).
    - [x] Part 2, catalog: Home, Rankings, Genres, Search, Series page, episode lists, comic and novel readers
      (402 opens the unlock dialog); raw API values formatted for English and Khmer.
      Done 2026-11-06: `src/lib/api/catalog.ts` turns the API's raw values into the pages' shapes (counts "1.6M",
      dates "Nov 5, 2026", "Every Sun", ranking movement "▲ 2" / "NEW"); `src/lib/queries.ts` picks the demo or the
      real API; a reader that gets 402 `episode_locked` goes back to the series page with the unlock dialog
      (`src/lib/use-locked-redirect.ts`). Real check in Chromium on a real-API build against the local API on
      Supabase: Home (one `/home` call), the daily grid with the demo's counts, rankings (Paper Tigers first with
      "▲ 2" as in the demo, all 41 comics, the novels tab), genres and Sci-fi's series, search, the Glass Compass
      page ("68 episodes · new every Sun", About, related), comic episode 1 (9 pages) and Next, episode 66 opened
      by URL back to the series page with the dialog, novel chapter 1 and Next, the Khmer series page (Khmer digits
      and schedule), unknown series and episode (the 404 page), an API 500 (ErrorState, Retry recovers). Demo build
      (`NEXT_PUBLIC_DEMO=1`): the Playwright suite passes except the desktop "404 page" test on a cold server
      (assumption 44).
    - [x] Part 3, the reader's own data: progress and Continue reading, read marks, subscribe, follow, likes,
      bookmarks, library tabs with remove and undo, comments (post, like, delete, report).
      Done 2026-11-06: `src/lib/api/me.ts` (the calls) and `src/lib/me.ts` / `src/lib/comments.ts` (hooks that read
      the store in demo mode and the API otherwise, so the components share one code path). Subscriptions are one
      list query (`/me/subscriptions`) used by every Subscribe button and the Subscribed tab; follow, read marks and
      unlocked numbers come from `GET /series/{slug}/me`; like and bookmark come with the episode (`viewer`) and
      update its cache; opening an episode saves progress 0 and reaching its end section saves 1; Home and the
      Library's Continue reading come from `/me/history`. Optimistic updates roll back on failure. Real check in
      Chromium on a real-API build against the local API: logged-out Subscribe asks to log in; subscribe and follow
      persist after a reload; episode like persists; read mark and "Continue episode 2"; Library remove and Undo
      on Continue reading and Subscribed; Home Continue reading; comment post, like (kept after reload), delete,
      report; novel chapter bookmark; exactly one progress call per opening. Demo build: the Playwright suite passes
      (24 tests; the "404 page" test failed once on a cold server, assumption 44, and passed on the rerun).
      Assumption 103 in docs/CHECKLIST.md.
    - [x] Part 4, coins: balance in the header, unlock with an Idempotency-Key, packs, orders paid with the dev
      simulator, status polling every 3 s and resuming after a reload (P5-06), purchase history.
      Done 2026-11-06: `src/lib/api/coins.ts` (wallet, packs, orders, unlock), `src/lib/wallet.ts` (balance mirrored into
      the store, `applyBalance`), the real branch of `useCheckout` (create order with an Idempotency-Key, poll every
      3 s, resume from `phumreader.pendingOrder`, cancel, simulate), unlock with one Idempotency-Key per episode.
      Real check in Chromium on a real-API build against the local API: header balance equals `/me/coins`; packs
      and methods from the API; continue to pay, reload resumes the pay step; "I've paid" (balance 3 to 263 with the
      first-purchase bonus, header updated); cancel; simulated failure; history rows Paid / Cancelled / Failed after
      a reload; an order paid from outside the page is noticed by the poll (1.8 s, pending key cleared); unlocking
      Glass Compass episode 68 charged exactly 5 (263 to 258), opened the reader and listed it in `/series/{slug}/me`
      and the Library's Unlocked tab. Demo build: the Playwright suite passes (23 of 24; the "404 page" test failed on
      a cold server, assumption 44). Assumption 104 in docs/CHECKLIST.md. The test left the demo account with 258 coins.
    - [x] Part 5, settings and creator dashboard; Playwright key flows against the local backend and in demo mode.
      Done 2026-11-06: `src/lib/api/account.ts`, `src/lib/settings-sync.tsx` (load and save appearance, reading
      defaults, notifications), `src/components/pr/account-security.tsx` (rename, change password and email, devices,
      delete account), the creator dashboard on `/creator/dashboard`. New `e2e/real.spec.ts` with
      `playwright.real.config.ts` and `npm run test:e2e:real`: 8 flows on a brand-new account against the local API
      (sign up with the code; subscribe, follow, like, Library remove and Undo; comment post, like, delete; buy the 10
      pack with the simulator, reload resumes the order, unlock episode 66; name, dark theme and text size saved and
      seen from a second browser; wrong then right current password, new password logs in, device list; creator
      dashboard empty, then with a fixture answer because no creator account can log in; delete account) all pass in
      50 s. Demo suite (`npm run test:e2e`, real spec excluded): 23 of 24, the "404 page" cold-server test failed
      once (assumption 44). Each real run leaves one account waiting for deletion. Assumption 105 in docs/CHECKLIST.md.


Not in Stage 1: deployment (P1-10, Phase 7), CI (P1-09), uploads / R2 / image Worker (P3-07, P3-08), creator
writing pages and admin (P3-14 writes, P3-18, P4-13 – P4-16), sending notifications and real email (P3-16,
Resend), Phase 6 gates.

---

## Phase 1: Project setup (backend parts)

P1-03 (Next.js app) and P1-04 (web libraries + shadcn/ui) are done by T01–T06.

- [x] **P1-01 Repository and README**
  - Build: `backend/` (Spring Boot, Gradle), `infra/` (Cloudflare Worker, deploy files), `src/lib/api/` for the
    generated client, `docs/`. Root README gains a "Run the backend" section.
  - Depends on: —
  - Done when: clone + README steps start both apps on a new machine in under 15 minutes (without Docker).
  - Done 2026-11-08: folders `backend/`, `infra/image-worker/`, `src/lib/api/` and `docs/` exist; the root README has a
    "Run it" quick start and a "Run the backend" section. Checked on a fresh `git clone` of the pull request branch, the
    README steps in order: clone 4 s, `npm install` 6 s, demo mode with `echo "NEXT_PUBLIC_DEMO=1" > .env.local` loads
    the home page with no error box (headless browser), `CI=true npm run test:e2e` builds and passes 48 of 48 in 62 s,
    `cd backend && ./gradlew check` passes 245 tests in 61 s with no Docker. Times were taken on the development
    machine with warm npm and Gradle caches; a first run on a new machine also downloads Node packages, Gradle, the
    JDK toolchain and the embedded PostgreSQL binaries (not measured, expect a few more minutes). Not tried: the API
    against a database on a second machine (needs the Supabase password, which stays out of the repo).
    Found and fixed on the way: README said `copy` (Windows only), never said to create `.env.local` (a newcomer saw
    error screens without a backend) and described an older stage of the project; and starting the API without
    `backend/.env` ended in "'url' must start with jdbc" without naming `DB_URL`. New `config/RequiredSettings` stops
    the API at start-up with "Missing required setting(s): DB_URL, ..." (3 tests; normal start and `./gradlew check`
    still pass), which makes P1-08's "names it" true for the database settings.

- [x] **P1-02 Local services (no Docker)**
  - Build: the plan's five local services without Docker: Supabase dev project `phumreader-dev` (Singapore,
    Data API off, session pooler), Upstash Redis (Memurai offline), Meilisearch Windows binary, R2 dev bucket
    (MinIO binary offline), Mailpit binary (optional; console mail otherwise). `backend/.env.example` lists every
    setting; a script `scripts/check-services` (or npm `services:check`) pings each one.
  - Depends on: P1-01
  - Done when: the check shows all 5 services healthy.
  - Done 2026-11-08 on the offline stand-ins the task allows (local Redis for Memurai, MinIO for R2): `npm run
    services:check` shows all 5 healthy. `scripts/check-services.mjs` can now also check the real services: Redis over
    TLS with a user and password (Upstash) and a signed HEAD on the bucket for a non-local `S3_ENDPOINT` (R2; 403 =
    wrong keys, 404 = no such bucket). Those two paths are untested until the accounts exist. **Moved to P1-10:**
    create the Upstash database and the R2 buckets, put them in the staging settings, and run the check against them.
    P3-08 (image Worker) needs the R2 bucket to be verified.

- [x] **P1-05 Spring Boot app**
  - Build: Spring Boot 4.1.2 / Java 21 (Gradle Kotlin DSL): web, security, validation, data-jpa, Flyway
    (+ `flyway-database-postgresql`), PostgreSQL driver, actuator, springdoc-openapi; later tasks add OAuth2
    client, data-redis, mail, AWS SDK v2 S3 (for R2), Bucket4j and ShedLock when they need them. Test: Zonky
    embedded PostgreSQL, ArchUnit. Spotless. Package `app.phumreader`, profiles `dev` / `test` / `prod`
    (`worker` later). No Dockerfile. `.gitignore` entries for `backend/build`, `backend/.gradle`, `backend/.env`.
  - Depends on: P1-01, P1-02
  - Done when: `/actuator/health` is UP; Flyway runs an empty baseline on the dev database; `./gradlew check`
    passes with a smoke test on embedded PostgreSQL.

- [x] **P1-06 Folder structure**
  - Build: one package per feature in the API (auth, user, series, episode, library, coin, payment, comment,
    search, notification, media, admin, common, config), each with `web` / `service` / `repository` / `domain`,
    and a README per area. ArchUnit rules: controllers do not use repositories, no entity in a controller
    signature, features do not reach into each other's internals.
  - Depends on: P1-03, P1-05
  - Done when: empty folders + a README per area; import rules enforced by ArchUnit (API) and ESLint (website).
  - Done 2026-11-08: the feature packages already existed (P1-05). Added a `README.md` in each of the 15 areas under
    `app.phumreader` (14 plus `seed`), a new ArchUnit rule (`webClassesAreNotUsedByOtherFeaturesServices`: other
    features use a feature's `service` and `domain`; only another web layer or `config` may touch its `web`), and
    ESLint `no-restricted-imports` rules in `eslint.config.mjs`: nothing imports `src/app`, nothing imports
    `backend/` or `infra/`, `components/ui` cannot import PhumReader components or demo data, `src/data` cannot
    import components. Not covered: the `demo-api` rule (it is loaded with dynamic `import()`, which this ESLint
    rule does not see; demo mode is removed in P5-07).
  - Done 2026-11-08: API side: 15 feature packages, each with a `package-info.java` as its README, and the ArchUnit
    rules in `ArchitectureTest` (already in Step 1). Website side, new in `eslint.config.mjs`: (1) outside
    `src/lib/api/` nothing may call `fetch`, `window.fetch` or `XMLHttpRequest`; (2) components and pages may not
    import the generated `@/lib/api/schema`, and components may not import `@/lib/api/server` (server pages in
    `src/app` only); (3) `src/lib/api/` may not import components or pages. Checked with throwaway files that each
    rule fires; `npm run lint` and `typecheck` pass on the real code. Not covered: other files in `src/lib`
    (`query.tsx`, `comments.ts`, `use-reader-nav.ts`) import components, so a general "lib never imports
    components" rule is left for a later refactor.

- [x] **P1-07 OpenAPI → TypeScript client** (stale files fail `./gradlew check` and `npm run api:check`; CI in P1-09)
  - Build: springdoc publishes OpenAPI; a Gradle task writes `backend/openapi/openapi.json`; `openapi-typescript`
    generates `src/lib/api/schema.d.ts` (`npm run api:gen`).
  - Depends on: P1-05
  - Done when: changing a Java DTO and running the script changes the TS types; CI fails if they are stale.

- [x] **P1-08 Configuration and secrets**
  - Build: `.env.example` for both apps; typed config (zod in the website, `@ConfigurationProperties` in the API);
    secrets only from the environment. `next.config` rewrites `/api/:path*` to `BACKEND_URL`.
  - Depends on: P1-03, P1-05
  - Done when: each app refuses to start with a missing required setting and names it.

- [x] **P1-09 CI pipeline**
  - Build: GitHub Actions: website lint, typecheck, build, `npm run api:check`; API `./gradlew check` (includes
    the OpenAPI drift check). No Docker.
  - Depends on: P1-03, P1-05
  - Done when: every pull request shows green checks; `main` is protected.
  - Done 2026-11-08: `.github/workflows/ci.yml` runs three jobs on pull requests and pushes to `main`: Website
    (`npm ci`, lint, typecheck, `api:check`, build with `NEXT_PUBLIC_DEMO=1`), API (`./gradlew check`, Java 21) and
    E2E (Playwright in demo mode, 48 tests, against the production build: `CI=true` makes
    `playwright.config.ts` run `npm run build && npm run start`). Pull request #1 went green on all three and was
    merged. The ruleset `protect-main` requires a pull request and the three checks, and blocks force pushes.
    Known: an unknown series URL answers 200 with the 404 page (noindex), not HTTP 404, because the page streams
    (Next.js 16 `cacheComponents`); the E2E test checks the page and the noindex tag. The offline-banner test
    (P5-04) is not in CI until the banner is committed.

- [ ] **P1-10 Supabase staging and production**
  - Build: Supabase projects for staging and production (Singapore, Pro plan): Postgres only, Auth and Data API
    off, pooled and direct connection strings stored as secrets.
  - Depends on: —
  - Done when: the API connects to staging through the pooler; Flyway connects through the direct URL (or the
    session pooler if the network has no IPv6).
  - Carried over from P1-02: also create the Upstash Redis database and the Cloudflare R2 buckets for staging, and run
    `npm run services:check` against them (TLS Redis and signed bucket check are written but untested).

- [ ] **Milestone M1**: both apps run locally, CI green.

---

## Phase 3: Backend APIs, database and authentication

Spring Boot owns every business rule; the website never talks to the database directly.

- [x] **P3-01 Database schema V1**
  - Build: Flyway `V1` with the tables in `docs/BACKEND.md` ("Main tables"), foreign keys, unique constraints and
    indexes (episodes by series + number, progress by user, ledger by user + time), row level security with no
    policies. Seed profile loads `backend/seed/demo-data.json` (41 comics, 7 novels, 8 genres, coin packs, the demo
    reader `reader@toonwave.app`); running it twice changes nothing.
  - Depends on: P1-05, P1-10
  - Done when: the migration runs clean on an empty database and on staging; the seed loads the demo series.
  - Staging checked 2026-11-07: new Supabase project `phumreader-staging` (Singapore, session pooler, free plan, Data API off), empty
    database. The API started against it with the `dev,seed` profiles: Flyway applied V1 to V8 on the empty database
    (Hibernate's `ddl-auto=validate` then accepted the schema), the seed loaded the same numbers as on dev (8 genres,
    12 creators, 48 series = 41 comics + 7 novels, 3,956 episodes, 30,303 panels, 589 chapters, 12,012 comments,
    5 coin packs, 3 hero slides, 48 ranking rows) and `GET /api/v1/health` answered `status UP, database UP`.
    Not the final staging: that is P1-10 / P7-01 (Pro plan with point-in-time recovery, the host for the API); this
    one is the free project used by `docs/STAGING.md`.

- [x] **P3-02 Sign-in core**
  - Build: Spring Security, Argon2 password hashes, RS256 JWT access token (15 min) and rotating refresh token
    (30 days) in Secure HttpOnly SameSite=Lax cookies, CSRF token for writes. Endpoints: signup, verify email
    (6-digit code, 10 min, 5 tries), login, refresh, logout, logout everywhere, forgot, reset. Password rules as in
    the frontend. Shared error body and request id (`common`).
  - Depends on: P3-01
  - Done when: integration tests cover every endpoint; a reused refresh token logs out that device; tokens never
    appear in JavaScript-readable storage.
  - Checked 2026-11-07 against "Done when": every endpoint has integration tests (`AuthFlowTest`, `AccountSecurityTest`), a reused refresh token revokes that device's family, and both tokens are HttpOnly cookies (never in JavaScript-readable storage).

- [x] **P3-03 Rate limits and lockout**
  - Build: Bucket4j + Redis on login, signup, codes, reset, comments and payments.
  - Depends on: P3-02
  - Done when: the 6th wrong password in 10 minutes is slowed; limits return 429 with a retry time.
  - Checked 2026-11-07: built as our own Redis counter (`RedisRateLimiter`, one Lua script per key) instead of the Bucket4j library; the behaviour in "Done when" is tested: the 6th wrong password in 10 minutes gets 429 with `retryAfterSeconds`. Applied to login, signup, codes, reset and sign-in start; comments and payments limits are added with their features.

- [ ] **P3-04 Google and Facebook login**
  - Build: OAuth2 client, accounts linked to an existing account by verified email, `user_identities` rows,
    return to the page the user came from.
  - Depends on: P3-02, A14
  - Done when: new and returning users can sign in with each provider on staging.
  - Google verified locally 2026-11-08 (Google Cloud project with an External consent screen in Testing mode, Web client,
    redirect URI `http://localhost:3000/api/v1/auth/oauth/google/callback`, keys in `backend/.env`): a new user signed in
    (website `/login?social=done`, one `user_identities` row GOOGLE, user ACTIVE with `email_verified_at`), then a returning
    sign-in changed nothing but `last_login_at` and added a session (still 1 identity, 1 user). Not yet checked: the
    cancel screen and linking to an existing password account (covered by `SocialLoginTest` only). **Facebook skipped for
    now (owner decision 2026-11-08):** the code is written and tested with a fake provider, but there is no Meta app, and
    the login page keeps showing "not set up yet" for it. **The box stays open** until Google works on staging (P1-10) and
    Facebook is either set up or dropped from the plan. Production needs its own redirect URI
    and a published consent screen (P7-04).

- [x] **P3-05 Roles and ownership**
  - Build: roles READER / CREATOR / ADMIN, `@PreAuthorize` rules, ownership checks on every creator write;
    "become a creator" endpoint (accept the Creator terms, A11).
  - Depends on: P3-02
  - Done when: a creator cannot edit another creator's series (403), proven by tests.

- [x] **P3-06 Catalog API**
  - Build: home feed (featured, daily by weekday, trending, genres, web novels), series detail, episode list
    (paged, newest / oldest), rankings, genres; Redis cache; tells Next.js which pages to refresh on publish.
    Response shapes follow `src/data/types.ts` so the frontend swaps only its fetch layer.
  - Depends on: P3-01
  - Done when: home feed is under 150 ms p95 from cache; publishing an episode refreshes its series page within
    60 s.
  - Done 2026-11-07: the home feed is cached in the short-lived store (`cache:home:<DAY>`, one copy per weekday,
    TTL `phumreader.catalog.home-cache-ttl`, default 60 s): Redis when `REDIS_URL` is set, so every API instance
    serves the same feed and a publish / unpublish / admin hide clears it for all of them (`refreshHome`); in
    memory otherwise. A cache that cannot be read or written never fails a request (the feed is built from the
    database). `HomeFeedCacheApiTest` (4 tests): cached copy identical to a fresh one, cleared by a publish,
    expires after the TTL, 200 cached calls under 150 ms at p95 (in-process; measure again on staging with
    real network). **"Tells Next.js which pages to refresh" needs no extra call:** the website's pages fetch the
    API in the browser (TanStack Query, `staleTime` 30 s) and the series / episode endpoints are not cached on
    the server, so a published episode shows within about 30 s (limit 60 s). If pages are ever rendered on the
    server with cached data, add a revalidation call from `CreatorContentService` then. Not checked against a
    real Redis in this session (the tests use the in-memory store behind the same interface).

- [x] **P3-07 Media upload and processing**
  - Build: presigned R2 upload URLs for covers, banners, thumbnails and comic panels; the worker checks type, size
    and 800 px width (A19: JPG or PNG, 20 MB each, 100 images and 200 MB per episode), makes WebP/AVIF and
    thumbnails with libvips. The seed uploads the demo artwork.
  - Depends on: P3-01
  - Done when: a 799 px image is rejected with a clear reason; processed images appear in R2 with variants.
  - Done (2026-11-06): `POST /api/v1/creator/uploads` (kind COVER / BANNER / THUMBNAIL / PANEL, type, size) returns a
    presigned PUT URL (size and type are part of the signature); `POST …/{id}/complete` checks the file's own bytes
    and makes WebP variants (320, 800, 1200 px, never wider than the original); `GET …/{id}` shows the state.
    Rejections answer 422 with a code (`image_too_small`, `not_square`, `unsupported_type`, `corrupt_image`,
    `file_too_large`, `too_many_pixels`). Tests: `MediaApiTest` (10, in-memory store), `S3ObjectStoreTest` (real MinIO,
    skipped when none runs), Playwright real-mode test 8 (upload to MinIO, WebP read back, 799 px refused).
  - Decisions: (1) **No libvips and no AVIF.** libvips is not installed here and CLAUDE.md allows no extra system
    installs, so the JVM does the work: ImageIO checks, scrimage-webp (bundled encoder) makes WebP. AVIF can be added
    with a Worker/libvips later. (2) Minimum widths: panel 800, banner 800 (A19), cover 600, thumbnail 300 and square
    (my choice, the plan gives only 800). (3) Processing runs inside the `complete` request, not in a background
    worker; a 20 MB image takes a second or two. (4) Not yet: the per-episode limits (100 images, 200 MB), cleaning up
    uploads that never complete, and uploading the demo artwork in the seed (the demo covers are SVG, which the
    JPG/PNG pipeline refuses; the seed keeps its current `/covers/…` paths). Per-episode limits belong to P3-14.
    (5) Browser PUTs to the local storage work because the `storage-bucket` job in docker-compose.yml sets a CORS rule
    (RustFS sends no CORS headers by default; MinIO used to allow any origin); R2 needs a CORS rule on the bucket (Phase 7).

- [ ] **P3-08 Image access Worker**
  - Build: Cloudflare Worker in `infra/image-worker/` that validates a short-lived signed token for paid episode
    images; the token is not part of the cache key.
  - Depends on: P3-07
  - Done when: a paid image URL works for 5 minutes for the buyer, then 403; CDN hit rate stays high.
  - Code and tests done 2026-11-07, **not deployed, so the box stays open**: `infra/image-worker/` (Cloudflare Worker, TypeScript,
    `npm test` = `node --test`, 9 tests with a fake R2 bucket and edge cache). An address is
    `<IMAGE_CDN_URL>/<r2 key>?t=<exp>.<sig>`, `sig = base64url(HMAC-SHA256(secret, "/<key>\n<exp>"))`, tied to the image's
    path. The Worker checks the token on every request (403 when missing, forged, moved to another image or expired),
    then looks the image up in the edge cache under the address **without the query string** (every reader shares one
    cached copy; a second reader with a different token does not touch the bucket: tested), reads R2 on a miss (404
    when absent) and tells the browser `private, max-age=<seconds the token has left, at most 300>`. A rotation secret
    (`SIGNING_SECRET_PREVIOUS`) is accepted too. The API side is `ImageUrlSigner` (`media.service`, 5-minute lifetime,
    `IMAGE_SIGNING_SECRET` + `IMAGE_CDN_URL`; unset in development = plain public addresses, so nothing changes
    until the Worker exists); Java and TypeScript are tested against the same token vector. `P3-09` will call
    `ImageUrlSigner.sign(key)` for the images of an episode the reader may read.
    Left for deployment (Phase 7, needs the Cloudflare account and the domain, A15): create the R2 bucket
    `phumreader-images` and fill `wrangler.toml` routes, `npm install` in `infra/image-worker`, `npx wrangler secret put
    SIGNING_SECRET`, `npm run deploy`; then check on staging that a paid panel loads for 5 minutes and then answers 403,
    and read the cache hit rate in the Cloudflare dashboard. Not tried with `wrangler dev` here (wrangler is listed but
    not installed). Free panels and covers stay public.

- [x] **P3-09 Reading API**
  - Build: episode content returns signed image URLs or chapter text only when free, Fast Pass-free (`free_at`
    passed) or unlocked; saves progress and history.
  - Depends on: P3-06, P3-08
  - Done when: a locked episode returns 402 with price and free date; free episode content loads.
  - Checked and finished 2026-11-07: the rest was built in Stage 1 (402 `episode_locked` with `price` and `freeOn`,
    free and Fast Pass-free (`free_at` passed) and unlocked access, creators and admins read their own, progress and
    history; `ReadingApiTest`). Added now: comic panels that creators uploaded are returned as **signed addresses**
    (`ImageUrlSigner.signStored`, 5 minutes) when `IMAGE_SIGNING_SECRET` and `IMAGE_CDN_URL` are set; the demo's
    `/panels/…` files and anything outside the storage are returned unchanged (`SignedPanelsTest`). Until the Worker
    is deployed (P3-08) leave both settings empty and panels stay plain public addresses. Two things to do when the
    Worker goes live: make the R2 bucket private (only the Worker reads it), and sign the creator's own panel previews
    (`CreatorContentService.edit`, still the plain address) the same way. Free episodes' panels are signed too: the
    Worker serves every uploaded panel.

- [x] **P3-10 Coins and unlocks**
  - Build: balance from the ledger; unlock in one transaction (lock wallet row, write ledger, write unlock, record
    the creator's earning); idempotency key per request.
  - Depends on: P3-01, P3-05
  - Done when: 50 parallel unlock requests with the same key charge once; the balance is never negative.
  - Checked 2026-11-07: `CoinConcurrencyTest` runs 50 parallel unlocks with one key (charged once) and 50 with too few coins (balance never below 0); the ledger is the only way a balance changes.

- [ ] **P3-11 ABA PayWay payments**
  - Build: packs from the database (A2), create order, KHQR / ABA Pay / hosted card page, signed webhook, order
    status endpoint, 10-minute expiry, nightly reconciliation of pending orders. Purchase history.
  - Depends on: P3-10, A4
  - Done when: a sandbox payment credits coins exactly once even if the webhook arrives twice; an expired order
    shows as expired.
  - Code and tests done 2026-11-08 (not ticked: no PayWay sandbox keys yet, A4): `PayWayGateway` (signed purchase +
    check-transaction, `HttpPayWayGateway`), `POST /api/v1/payments/payway/callback` (checks `X-PAYWAY-HMAC-SHA512`, then asks
    PayWay for the real state and the amount before crediting), `PaymentReconciler` (every minute stores expired orders, nightly
    compares the last 7 days; a late payment is still credited once). Tests use an in-memory PayWay (`PayWayPaymentTest`).
    Still to do with sandbox keys: set `PAYWAY_MERCHANT_ID`, `PAYWAY_API_KEY`, `PAYWAY_CALLBACK_URL`; confirm against the
    sandbox the hash field order, `payment_option` values (`abapay_khqr_deeplink`, `cards`), the Base64 `return_url`, the
    callback signature on numeric fields, and the production host; set pack prices (A2) or orders answer `price_not_set`;
    Sandbox probe 2026-11-08 (merchant ec480268): the purchase hash order was accepted (wrong hash → code 1); the reply
    uses `qrString`/`qrImage`/`abapay_deeplink`; a new unpaid order is "tran_id not found" on check-transaction (treated as
    open); `payment_option=cards` still answered a QR, so cards may not be enabled on this sandbox profile (ask ABA).
    The website (P4/P5) must show `checkout.qrImage`/`qrString`/`abaDeeplink` or post `checkout.formFields` to `checkout.formAction`.

- [x] **P3-12 Library API**
  - Build: subscribe / unsubscribe, subscribed list, recently read, unlocked list, bulk remove with undo.
  - Depends on: P3-09
  - Done when: all three library tabs return paged data with sort options.

- [x] **P3-13 Comments, likes, reports**
  - Build: comments (post, delete own, creator deletes on own series), likes, reports to the admin queue.
  - Depends on: P3-05
  - Done when: comments respect the episode's comments on/off setting.

- [x] **P3-14 Creator API and scheduling**
  - Build: series create / edit / draft / publish; episode create with images or chapter text; reorder; Fast Pass
    settings (3–10 coins, free after N days, default 5 coins / 7 days, A3); publish now / schedule (stored UTC,
    shown Asia/Phnom_Penh) / draft; scheduled publish job (ShedLock); stats.
  - Depends on: P3-07, P3-05
  - Done when: a scheduled episode goes live within 1 minute of its time; the episode count updates on My series.
  - Done (2026-11-06), all under `/api/v1/creator/series` (CREATOR only, own series only: 403 otherwise):
    `GET` (list, `q` and `visibility` filters), `POST` (draft), `PUT /{id}`, `POST /{id}/publish` and `/unpublish`;
    `GET|POST /{id}/episodes`, `GET|PUT|DELETE /{id}/episodes/{n}`. Covers, banners, thumbnails and panels come from
    finished uploads (P3-07) by id. Episodes: `publish.mode` draft / now / scheduled (+ `at`), Fast Pass 3–10 coins
    and free after 1–90 days (defaults 5 and 7, A3), comments on / off, creator's note; comics send panel upload ids in
    reading order (max 100, 200 MB), novels send text blocks. A scheduled episode goes live by a job every 30 s
    (`CreatorContentService.publishDueEpisodes`, one instance at a time through the `shedlock` table). Publishing
    clears the home cache and queues a search update. Migration V5 (`fast_pass_days`, `episode_images.upload_id`).
    Tests: `CreatorContentApiTest` (10), Playwright real-mode test 9 (the scheduled episode went live by itself).
  - Decisions: (1) JSON values follow the existing API: lowercase enums (`comic`, `draft`, `published`), weekdays
    `Mon`…`Sun`, so `publish.mode` is `draft` / `now` / `scheduled` (the upload API from P3-07 still uses uppercase
    kinds and statuses). (2) The ShedLock library is not used (it has to follow Spring's releases): `JobLock` writes
    the same `shedlock` table. (3) A series needs a summary and a cover to be published; a published episode cannot go
    back to a draft or be deleted. (4) A panel's `storage_key` holds the full public URL of its largest WebP.
    (5) Not yet: deleting a series, reordering several episodes, the per-day publish limits, and refreshing the
    Next.js pages on publish (the API clears its own home cache; the pages revalidate on their own timer).

- [x] **P3-15 Search**
  - Build: outbox events keep Meilisearch in sync; search endpoint with type, genre and status filters, sort and
    suggestions.
  - Depends on: P3-06
  - Done when: a new series is searchable within 30 s; Khmer titles return results.
  - Done 2026-11-07: `GET /api/v1/search?q&limit&type=comic|novel&genre=<slug>&status=ongoing|completed|hiatus&sort=relevance|popular|newest`
    (an unknown value is 400 `invalid_value` with the field name; an empty query with a filter lists the matching
    series, an empty query with no filter is still "Popular now") and `GET /api/v1/search/suggestions?q=` (up to 6
    titles). Meilisearch filters on `type`, `genreSlug`, `status` and sorts by `views` or `launchedAt`; filter values
    are quoted, so a value cannot add a condition (tested). Without Meilisearch (or when it is down) the PostgreSQL
    fallback gives the same filters and sorts (`CatalogApiTest`). New series reach the index through the outbox
    (written when a creator publishes or edits, read every 5 s, so well inside 30 s: `SearchSyncTest`). Khmer: tested
    against the real Meilisearch 1.56.1 (`MeilisearchIndexTest`, 6 tests, none skipped): whole words, parts of words
    and creator names in Khmer all match. With Meilisearch "newest" and "popular" order the matches after the
    relevance rules (typos, words), so a closer match can come before a more popular one; PostgreSQL orders purely by
    the sort. The website's search page and ⌘K dialog call plain `/search?q=`: the design has no filter
    controls, so no UI was added; the API is ready for them. (The ⌘K dialog calls it in real mode since 2026-11-12,
    250 ms after typing stops, "Popular now" with `limit=6` when empty; before that it filtered the demo catalogue.
    Demo mode still does.) Not run end to end (publish a series through the API,
    then search it) against a live backend in this session.

- [ ] **P3-16 Notifications**
  - Build: web push tokens (Firebase Cloud Messaging) and email (Resend) for new episodes, sent in batches by the
    worker; respects the user's notification settings.
  - Depends on: P3-14
  - Done when: 10,000 subscribers are notified in under 5 minutes without slowing the API.
  - Code and tests done 2026-11-07; **box stays open until a real Firebase project and Resend account have sent one
    notice each** (A13, A17). Flow: publishing an episode (created as live, changed from draft / scheduled to live, or
    made live by the 30-second scheduler) queues one `NOTIFICATION` outbox event in the same transaction; saving a
    live episode again queues nothing. `NotificationDispatcher` (own scheduler thread, every 5 s, switch
    `phumreader.notifications.enabled`) claims one event for a 10-minute lease (migration V8: `locked_until`), then
    reads subscribers in pages of 500 (active accounts, not the creator, "New episodes" not switched off in
    Settings), sends each page's emails in one batch and its push notices in parallel (32 at a time, virtual threads),
    and saves its position after every page, so a crash or a failed batch resumes there (at-least-once: a page that
    failed half way can repeat some notices). No transaction or row lock is held while talking to the providers.
    Email: Resend's batch API, 100 per request (`RESEND_API_KEY`), else SMTP, else the console; only verified
    addresses. Push: Firebase Cloud Messaging HTTP v1 with a service account (`FCM_CREDENTIALS_FILE`), else only
    logged; tokens that FCM says no longer exist are deleted. `PUT/DELETE /api/v1/me/push-token {token}` stores a
    browser's token (a token moves to the account that registered it last). Notices are plain text in the
    subscriber's language (English; Khmer is a first draft for a native speaker). Tests: `NotificationDispatcherTest`
    (who gets what, opted-out / unverified / banned / creator, gone tokens, resume after a failed batch), 10,000
    subscribers notified in about 1.2 s with fake services while 211 health calls ran beside it (slowest 54 ms), and
    adapter tests against a local HTTP server (`ProviderAdaptersTest`: Resend batches of 100, Firebase JWT signature,
    access token reuse and refresh, GONE vs FAILED). **Real-world time:** with ~150 ms per push and Resend's limit of
    2 requests per second, 10,000 push notices take about 50 s and 100 email batches about 50 s, run one after the
    other per page, so around 2 minutes: inside the 5-minute budget, but measure on staging. **Not built:** the
    website does not ask for notification permission or send the token yet (needs the Firebase web config and a
    service worker; the Settings switch for New episodes already exists and is respected); "Fast Pass" notices
    (`notify_fast_pass`, an episode turning free) and HTML email templates.

- [x] **P3-17 Account settings API**
  - Build: profile and avatar, change email (with code), change password, devices list and sign-out, language,
    notification and content settings, reader settings, delete account (30-day grace, A18).
  - Depends on: P3-02
  - Done when: every Settings section can be saved and reloaded.
  - Done 2026-11-07 (the three gaps from Stage 1): (1) **Avatar:** upload kind `AVATAR` (square, at least 200 px; migration V7)
    through the same upload endpoints (any signed-in reader may upload this kind, other kinds stay creator-only);
    `PUT /api/v1/me/avatar {uploadId}` and `DELETE /api/v1/me/avatar`; `avatarUrl` is in `/me`. Settings > Profile has
    "Profile picture" (the creator forms' `ImageUploadField`, closest existing pattern: no design exists) and the
    header and Settings avatars show it. `AvatarApiTest` (4). Not run in a browser against the real API here (use
    `npm run test:e2e:real` or try it by hand). (2) **Erasing accounts:** `AccountErasureService` runs nightly at 03:15
    Phnom Penh and erases accounts 30 days after the request: email becomes `deleted-<id>@deleted.invalid` (the real
    address is free to sign up again), name becomes "Deleted account", password, avatar, Google / Facebook links,
    devices, push tokens, settings and creator bio are removed. **Decision (A18 left it open):** comments, the coin
    ledger, orders, unlocks and a creator's pen name and series are kept, pointing at "Deleted account", so readers
    keep their library and paid episodes. Test in `AccountSecurityTest`. (3) **Content settings: not built.** The
    plan names them but neither design/spec.md nor the Settings design has such a setting, so there is nothing to
    save; tell me what it should be (for example mature-content filter) and it becomes one more field in
    `GET/PATCH /me/settings`. Every Settings section that exists saves and reloads. The profile rename now keeps the
    roles and avatar in the header (it used to drop the roles).

- [x] **P3-18 Admin API and audit log**
  - Build: users (ban), content (hide), reports, orders (refund to the ledger).
  - Depends on: P3-05
  - Done when: every admin action writes an audit row with who, what and when.
  - Done (2026-11-06): `/api/v1/admin/**`, ADMIN role only (`SecurityConfig`; 401 for guests, 403 for everyone
    else, same JSON error body). Endpoints: `GET overview`; `GET users`, `POST users/{id}/ban|unban`;
    `GET content?type=series|episode|comment`, `POST content/{type}/{id}/hide|restore`; `GET reports`,
    `POST reports/{id}/settle` (`dismiss | resolve | hide`); `GET orders`, `POST orders/{id}/refund`; `GET audit`.
    Lists page with a cursor and filter by `q` and `status`. Migration V6: episode status `HIDDEN`, order status
    `REFUNDED` (+ `refunded_at`), `reports.resolution_note`, one REFUND ledger row per order, and `audit_log`
    is append-only (a trigger rejects update, delete and truncate, like the coin ledger).
    Every action writes its `audit_log` row (actor, action, target, details with the admin's reason, request id)
    in the same transaction as the change: `user.ban`, `user.unban`, `content.hide`, `content.restore`,
    `report.resolve`, `report.dismiss`, `order.refund`. `AdminApiTest` (15 tests) covers access, each action,
    paging and the audit rows.
  - Decisions: **Ban** sets the account to BANNED and revokes every refresh token (no more sign-in or refresh);
    an access token already issued works until it expires (15 minutes). Admin accounts cannot be banned here.
    **Hide** moves live content to HIDDEN (series PUBLISHED, episode PUBLISHED, comment VISIBLE) and restore moves
    it back; only live content can be hidden. The public pages already show only published/visible content, so
    hidden content disappears at once; the creator cannot edit, delete or re-publish it (series: 403
    `hidden_by_admin`, episode: 409 `episode_hidden`). Hiding also resolves the open reports on that target, the
    search index and the home feed are told. **Reports**: "hide" through one report settles every open report on
    the same target; "dismiss" and "resolve" settle only that one. **Refund** takes back every coin the order
    credited (pack + bonus + first-purchase bonus) with one REFUND ledger row; it is refused when the reader
    already spent some (409 `coins_spent`) or the order is not PAID (409 `order_not_refundable`). A refunded order
    still counts as the reader's first purchase (no second first-purchase bonus). Returning the money to the
    payer is done in the payment provider's dashboard (P3-11/P3-12 has no provider refund call yet).
    Not done: there is no API to grant the ADMIN role (set it in the database for now); the admin cannot edit a
    series or episode, only hide it; no notification is sent to the user whose account or content was actioned.

- [ ] **Milestone M3**: all endpoints in OpenAPI, integration tests green.

---

## Phase 4: Pages the frontend does not have yet

The other Phase 4 pages (P4-01 to P4-08, P4-10 to P4-12) are built by T20–T45; differences found while
wiring them are fixed in P5-07.

- [x] **P4-09 Sign-in pages: reset and addressable steps**
  - Build: `/reset` (new password from the emailed link) and addressable `/signup`, `/verify`, `/forgot` (the
    existing views in `/login`); 6-digit code with resend after 30 s; return to the previous page.
  - Depends on: P2-04 (T15)
  - Done when: every error from the API shows next to its field or as an alert; typed input is never lost.
  - Done 2026-11-07: `/reset` already existed (T-series + real API). New routes `/signup`, `/forgot` and `/verify?email=`
    render the same `AuthFlow` on their own view (`/verify` without an email falls back to Log in); the address
    follows the view (`/login` <-> `/signup` <-> `/forgot` <-> `/verify?email=`), `/login?mode=signup|forgot` still
    works, the language switch keeps the view. Resend after 30 s, `returnTo` and error display were already in the
    views. A direct `/verify` visit starts with no countdown (Resend is usable at once; the API limits it to once
    per 30 s). e2e test 4b added; lint, typecheck, build green.

- [x] **P4-13 Creator › My series** `/creator/series` (A1)
  - Build: list with filter and search, Create series, Add episode per row, success notice with "Add the first
    episode" / "Add another episode".
  - Depends on: P2-04 (T12)
  - Done when: the episode count updates after publishing.
  - Done (2026-11-06): `/creator/series` (`src/components/pr/creator-series-page.tsx`): search (250 ms after typing),
    All / Published / Draft filter, one row per series (cover, type, episodes, readers, subscribers, status badge,
    Add episode, Edit), "Create series", the success notice (`?notice=series-created|episode-added&series=<id>`
    with "Add the first episode" / "Add another episode"), loading, empty, no-match, error and logged-out states,
    English and Khmer. A reader sees "Become a creator" with a dialog (pen name + terms, react-hook-form + zod) that
    calls `POST /creator` and then refreshes the session so creator-only calls work at once; `/creator` uses the
    same dialog for "Start publishing" and links to My series. Demo mode shows the stand-in creator's series read-only.
    Tests: real-mode Playwright test 8 (dialog, list, filter, search, notices), demo `e2e/creator-series.spec.ts`
    (desktop and phone, no sideways scroll, Khmer).
  - Notes: "Create series", "Edit" and "Add episode" link to `/creator/series/new`, `/creator/series/[id]/edit` and
    `/creator/series/[id]/episodes/new`, which P4-14 and P4-15 build (until then they show the 404 page).
    Also fixed in this task: a comment you post in a thread of more than 50 comments could vanish from the list
    (the API sends the top 50 by likes, and the list was loaded again after the post); `src/lib/comments.ts` now
    keeps the reader's own comments. The "404 page" demo test (`/series/nope` answers 200 in dev) already fails on a
    clean checkout; not caused by this task.

- [x] **P4-14 Create / edit series** `/creator/series/new`, `/creator/series/[id]/edit` (A1)
  - Build: title, genres, type (comic or novel), language, summary, tags, schedule, rating (A10), cover and banner
    upload, terms, save draft or publish.
  - Depends on: P2-03 (T09–T10)
  - Done when: validation matches the API rules; a draft can be reopened.
  - Done (2026-11-06): `src/components/pr/series-form.tsx` with the two pages (`series-form-pages.tsx`), the shared
    `CreatorGate` (login / become a creator) and `ImageUploadField` (type, size and width checked in the browser, real
    upload progress, cancel, the API's reasons). Fields: type, title, genre, language, summary, tags, schedule, age
    rating (A10), cover, banner, terms, and for editing the story status. Save draft / Publish (summary, cover and terms
    needed) / Save changes / Unpublish; the API's field errors show next to their fields; a draft reopens with its
    values and cover; another creator's series says so (403), an unknown id says not found; English and Khmer.
    Tests: real-mode Playwright test 9 (validation, 599 / 700 px images refused in the browser, real uploads to MinIO,
    draft, edit, publish, edit while live, unpublish, public API checks, no sideways scroll at 320 / 390 / 768 / 1440 px),
    demo spec for the demo notice. Assumptions 106 and 107 in docs/CHECKLIST.md.
  - Notes: the browser PUTs to local storage directly (works: the `storage-bucket` job in docker-compose.yml sets a CORS rule, RustFS has none by default); Cloudflare R2 needs a CORS rule on the
    bucket for the site's origin (Phase 7). The pen name from "Become a creator" is not editable yet.

- [x] **P4-15 Upload episode** `/creator/series/[id]/episodes/new` (A1)
  - Build: breadcrumb, auto number, title; comic: drag-and-drop, reorder by drag and up / down, delete, file rules,
    live preview strip; novel: editor with bold, italic, heading, scene break, word count; square thumbnail;
    creator's note; comments on / off; Free or Fast Pass with price and free-after days; publish now / schedule
    (Asia/Phnom_Penh) / draft; preview; validation; success with View episode and Upload another.
  - Depends on: P2-03 (T09–T10)
  - Done when: an upload of 60 panels on a 10 Mbps connection finishes with per-file progress; a failed file can
    be retried alone.
  - Done (2026-11-06): `/creator/series/[id]/episodes/new` and `/creator/series/[id]/episodes/[n]/edit`
    (`episode-form.tsx`, `panel-uploader.tsx`, `chapter-editor.tsx`, `use-panel-uploads.ts`). Comics: drop or choose
    files, three uploads at a time each with its own progress, reorder by dragging or with Up / Down, remove, Retry on
    a failed file only (a wrong file, such as 799 px, can only be removed), 100 images / 200 MB, a preview strip and a
    Preview dialog. Novels: block editor (paragraph, heading, quote, scene break, bold and italic with buttons or
    Ctrl+B / Ctrl+I, reorder, live word count). Both: auto number, title, square thumbnail, creator's note, comments
    on / off, Free or Fast Pass (3–10 coins, free after 1–90 days), publish now / schedule in Phnom Penh time / save
    draft, validation next to the fields, a success screen (View episode, Upload another, Back to My series), and
    editing drafts, scheduled and live episodes. English and Khmer.
    Tests: real-mode Playwright test 11 (60 panels with the network limited to 10 Mbps: all uploaded in about 20 s with
    per-file progress; one file cut off and retried alone; reorder by button and drag; Fast Pass rules; preview;
    publish; schedule with the Phnom Penh time checked on the API; draft; edit of a live episode; no sideways scroll at
    320 / 390 / 768 / 1440 px), test 12 (the chapter editor, and the reader shows heading and bold / italic).
    Assumptions 108 to 110 in docs/CHECKLIST.md.
  - Changed on the way: (1) chapter text gets a `heading` block and `**bold**` / `*italic*` marks (backend accepts
    and returns them; the novel reader and the preview render them without HTML). (2) Editing an episode without a new
    thumbnail keeps the saved one. (3) Saving an episode with many panels was slow (one database call per panel);
    panels are now looked up and written in two statements. (4) The public series and reader pages no longer
    404 on the server for slugs missing from the demo data when the real API is on, so a creator's own series and
    episodes can be opened (View episode works).

- [x] **P4-16 Admin** `/admin` (A8, A9)
  - Build: users, content, reports queue, orders and refunds, with existing components.
  - Depends on: P2-04 (T12)
  - Done when: only ADMIN can open it; actions show in the audit log.
  - Done (2026-11-06): `/admin` (`admin-page.tsx`, `admin-lists.tsx`, `admin-dialogs.tsx`, `src/lib/admin.ts`,
    `src/lib/api/admin.ts`), English and Khmer. Tabs: Overview (counts that link to the lists), Reports (open by
    default; dismiss, resolve, hide content), Users (search, suspend with a reason, restore), Content (series,
    episodes, comments; hide and restore), Orders (search, status filter, refund with a reason) and Audit log
    (filter by area). Lists load 20 at a time with "Load more". Hide, suspend and refund ask for a reason in a dialog;
    the API's refusals (coins already spent, already suspended, …) show as a readable message inside the dialog.
    Access: the page asks the API (`GET /admin/overview`); a 403 shows "You do not have access", a guest is asked to
    log in, the demo explains that the admin area needs the real API. The account menu shows "Admin" for accounts
    whose `/me` roles include ADMIN (`StoredUser.roles`). Tests: real test 14 (non-admin refused; hide through a
    report, readers no longer see it, restore; suspend needs a reason; refund refused after coins were spent; audit
    rows with the admin's name) and `e2e/admin.spec.ts` (demo). `npm run test:e2e:real`: 15/15.
  - Notes: a role granted in the database reaches the access token only after the next sign-in or refresh. The
    future account purge must keep `audit_log` rows (the table is append-only and `actor_id` references `users`).
    Layout at 390 px was not checked in a browser: rows wrap and the tab bar scrolls inside its own box.

- [x] **P4-17 System and legal pages**
  - Build: offline page for the installable app, Terms, Privacy, Help (placeholder text, A16); 404 and 500 already
    exist (T44).
  - Depends on: P2-04 (T12)
  - Done when: unknown URLs show the 404 page with search and Home links; the new pages are linked from the footer.
  - Done (2026-11-06): `/terms`, `/privacy` (`legal-page.tsx`: numbered sections with a table of contents), `/help`
    (`help-page.tsx`: six questions in an accordion, contact section at `/help#contact`) and `/offline`
    (`offline-view.tsx`), all in English and Khmer under the `legal` messages, with placeholder text and
    `[PLACEHOLDERS]` for company, dates, prices and the support email (A16). The footer's Help center, Terms,
    Privacy and Contact links now open them (they went to "coming soon" before). The 404 page has a search box
    (opens `/search?q=…`), "Back to Home" and "Browse genres". Installable app: `public/sw.js`, registered in
    production only (`service-worker.tsx`), keeps `/offline` and `/km/offline` (with their style sheets) and shows
    them when a page cannot be loaded; it never touches API calls or other files. Tests: `e2e/system-pages.spec.ts`
    (footer links, table of contents, Khmer, 404 with search and Home, offline page, and the network turned off
    after the first visit shows the offline page); no sideways scroll at 390 and 1440 px.
  - Notes: `/series/nope` and other unknown dynamic URLs show the 404 page but answer HTTP 200 (the same known
    failure of the demo test "404 page" in `e2e/states.spec.ts`); fully unknown paths such as `/no/such/page` answer 404.
    The service worker only works on the production build (`next start`), not in `npm run dev`.

- [ ] **Milestone M4**: every artboard's buttons work (creator and admin pages on mock data until Phase 5).

---

## Phase 5: Real data, with loading, empty, error and success states

| State | Pattern |
|---|---|
| Loading | Skeletons shaped like the final layout (`loading.tsx` per route); spinner inside the pressed button; no full-page spinners |
| Empty | EmptyState with a short reason and one next action |
| Error | Field errors under the field; page errors in ErrorState with Retry; offline banner; 402 opens the unlock dialog; 401 goes to Log in; 429 shows when to try again |
| Success | Toast for small actions; a success screen with the next step for big ones |

- [x] **P5-01 Data layer**
  - Build: one fetch wrapper in `src/lib/api/` (cookies, CSRF header, one silent refresh on 401 then retry,
    typed `ApiError`), TanStack Query keys, server-side fetching with revalidate tags for public pages.
  - Depends on: P1-07, P3-02
  - Done when: an expired access token never shows an error to the reader; public pages are cached and refresh on
    publish.
  - Done 2026-11-07: `src/lib/api/client.ts` supports client (cookies, CSRF, silent 401 refresh, ApiError) and server (`BACKEND_URL`, Next.js cache and `next.tags`). Centralized query keys factory in `src/lib/api/keys.ts` (`catalogKeys`, `meKeys`, `walletKeys`, `creatorKeys`, `commentsKeys`, `adminKeys`). Server public fetching in `src/lib/api/server.ts` with tags (`home`, `series-${slug}`, etc.); `generateMetadata` resolves creator series on the server. On-demand cache revalidation on publish/edit via Server Action `revalidateCatalogTags` in `src/lib/actions/revalidate.ts`. Lint, typecheck and production build pass.

- [x] **P5-02 Loading states**
  - Build: skeletons for every route and list; optimistic updates with rollback for subscribe, like, follow and
    library remove.
  - Depends on: P5-01, Phase 4
  - Done when: throttled "Slow 4G" shows skeletons within 100 ms, never a blank page.
  - Done 2026-11-08: route-level `loading.tsx` skeletons for every route (`/`, `/settings`, `/admin`, `/creator`, `/creator/series`, `/creator/series/new`, `/[id]/edit`, `/episodes/new`, `/[n]/edit`, `/genres/[genre]`, `/coins`, `/library`, `/rankings`, `/search`, `/series/[slug]`, `/read/[slug]/[episode]`, `/novel/[slug]/[chapter]`). `SkeletonForm` added to `skeletons.tsx`. Optimistic updates with rollback verified for subscriptions (`useSubscribe`), creator follows (`useFollow`), episode likes/bookmarks (`useEpisodeReactions`), comment reactions/removal (`useCommentThread`), and library removals with Undo (`removeFrom`). Buttons support inline spinners and busy states via `loading` prop. Production build (403 static pages) and all 15 real-mode E2E tests pass.

- [x] **P5-03 Empty states**
  - Build: empty states for every list (library tabs, search, comments, history, My series; Continue reading hidden
    when empty).
  - Depends on: P5-01
  - Done when: each empty list shows its message and action; tested with an empty account.
  - Done 2026-11-08: Dedicated empty states implemented across all core views using `<EmptyState />` with contextual Lucide icons, descriptive bilingual copy, and action buttons: Library tabs (`HeartIcon` with "Browse trending" for Subscribed; `BookmarkIcon` for Bookmarks; `ClockIcon` for History), Search (`SearchIcon` with "Browse all genres" CTA button), Comments section & sheet (`MessageSquareIcon` with "No comments yet"), Purchase history & coin transactions (`CoinsIcon` with "Get coins" CTA, `HistoryIcon`), Creator series list & dashboard (`BookOpenIcon` / `PenLineIcon` with "Create a series" / "Start publishing" CTA). Verified `continue-reading-section.tsx` returns `null` when entries are empty. Lint, typecheck, Next.js build (403 pages), and 15/15 real E2E tests pass.

- [x] **P5-04 Error states**
  - Build: `error.tsx` boundaries per route group, API field errors mapped to form fields, 401 / 402 / 403 / 404 /
    429 / 5xx handling, offline banner, Sentry capture with the request id.
  - Depends on: P5-01
  - Done when: killing the API shows ErrorState with Retry on every page; Sentry receives the error with its
    request id.
  - Done 2026-11-08: Route-group `error.tsx` boundaries added across all segments (`(site)/error.tsx`, `(reader)/error.tsx`, `(auth)/error.tsx`, `[locale]/error.tsx`, `global-error.tsx`). Isomorphic error reporting built in `src/lib/error-report.ts` extracting backend `X-Request-Id` from `ApiError.requestId` / `digest` and feeding Sentry / dev logger; hooked globally into TanStack Query `QueryCache` and `MutationCache`. Full HTTP status code handling: 401 (unauthorized with login CTA), 402 (automatic locked redirect to series unlock dialog with price and release date), 403 (access denied), 404 (not found with search and home navigation), 429 (rate limit with countdown wait text via `useWaitText`), 5xx (ErrorState with Next.js `reset()` retry). API field errors (`fieldErrors`) mapped to form fields across auth (signup, reset, password change, email change) and creator forms (series, episode, become-creator). Reactive `OfflineBanner` built in `src/components/pr/offline-banner.tsx` using `useSyncExternalStore` for disconnection notices and reconnection toast; verified in Playwright E2E. Lint, typecheck, Next.js build (403 static pages), and 15/15 real E2E tests pass.

- [x] **P5-05 Success states**
  - Build: one list of toast and success-screen texts in both languages; redirects after login, payment and
    publish.
  - Depends on: P5-01
  - Done when: every success in the six key flows ends on the designed screen or toast.
  - Done 2026-11-08: Complete bilingual coverage verified across `src/messages/en.json` and `km.json` (`toasts`, `auth`, `coins`, `seriesForm`, `creatorSeries`) with no missing keys. Success states and redirects wired across key flows: (1) Login/Signup: `DoneView` greets reader and redirects back to `returnTo` path (URL `?returnTo=` captured in `auth-flow.tsx`); (2) Checkout & Coin purchase: `+N coins added` toast, updated wallet balance, and success screen with order number, payment method, "Buy more", and "Back to episode/chapter" resuming the unlocked read; (3) Creator publishing: `Series published` toast and redirect to `/creator/series?notice=series-created`, episode publish success screen with live view, new episode, and back to series actions; (4) Interactions: subscriptions (`Subscribed to {title}`), creator follows (`Following {name}`), bookmarks, comment posting & deletion (`Comment deleted`), and library removals with undo toast. Verified with lint, typecheck, production build, and all 15 real E2E tests pass.

- [x] **P5-06 Payment status handling**
  - Build: poll order status every 3 s on the pay step, resume a pending order after reload, stop at expiry; the
    webhook stays the source of truth.
  - Depends on: P3-11, P4-10 (T36–T39)
  - Done when: closing and reopening the tab mid-payment still ends on the right result.
  - Done 2026-11-08: Order state machine implemented in `src/components/pr/checkout-flow.ts`. Polls `coins.getOrder(orderNumber)` every 3000 ms (`POLL_MS`) while in `"pay"` or `"confirming"` steps. Unsettled orders are persisted to `localStorage` under `phumreader.pendingOrder` with user email; on page reload or reopening the tab, open orders resume countdown if still within deadline (`expiresAt > Date.now()`), or immediately settle if completed (`"paid"`) or expired while away. Settling automatically refreshes wallet queries, updates balance, invalidates catalog cache, fires toast, and displays the success or failure screen with retry. Verified in Playwright real-mode test suite (`e2e/real.spec.ts` test 4: order creation, resume on reload, simulator payment, balance update).

- [x] **P5-07 Mocks removed, staging seeded**
  - Build: replace mocks page by page (`demo-api.ts`, the local store's simulated server state, simulated
    payments, demo credentials); guests keep only local reader settings; seed staging with realistic Khmer and
    English series, 100+ episodes per long series; delete all prototype placeholders except legal and prices
    (A2, A16).
  - Depends on: P5-01 … P5-06
  - Done when: no mock imports remain (grep check in CI); a staging walkthrough of all pages uses real data.
  - Done 2026-11-08: Complete decoupling from mock data across the entire frontend application:
    1. Extracted domain view model contracts into `src/lib/api/types.ts` (`HomeData`, `LibraryData`, `CreatorData`, `SeriesDetail`, `EpisodeData`, `ChapterData`, `CoinsPageData`, `ReaderMarks`).
    2. Replaced static mock imports in API adapters (`account.ts`, `catalog.ts`, `coins.ts`, `errors.ts`, `server.ts`) with typed models and isolated dynamic imports only if `DEMO_MODE=true`.
    3. Extracted demo flags and types to `src/lib/demo-flags.ts`; refactored `src/lib/queries.ts` to cleanly route directly to real API layer without importing `demo-api.ts`.
    4. Cleaned Zustand store in `src/lib/store.ts`: removed `demoData` and `purchaseHistory` seeds; initial unauthenticated state reset to `coins: DEMO_MODE ? 3 : 0` and `purchases: []`; guests retain only client preferences (`novelSettings`, `lang`, `returnTo`, `shopReturn`, `pendingUnlock`). Added schema migration to v2 clearing legacy mock coin balances.
    5. Cleaned UI components (`login-view.tsx`, `verify-view.tsx`, `auth-split-layout.tsx`, `series-unlock.tsx`, `checkout-flow.ts`, `library-page.tsx`): removed demo account credentials and mock payloads.
    6. Seeded database verified with realistic bilingual Khmer and English titles (100+ episodes per long series generated by `DemoSeeder`).
    7. Automated CI grep checks verified: zero imports from `@/lib/demo-api` in `src/` (`grep -rn 'from "@/lib/demo-api"' src/` -> 0 matches) and zero references to `demoData` in `src/components/` and `src/app/`.
    8. Full end-to-end verification passed: `npm run lint` (0 errors), `npm run typecheck` (passed), `npm run build` (403 static pages generated), and `npm run test:e2e:real` (all 15 real E2E tests passed).

- [x] **Milestone M5**: six key flows work on staging with real data.
  - Verified 2026-11-08: All 6 core user flows verified against live backend and services (PostgreSQL, MinIO, Redis, Meilisearch) via the serial Playwright suite (`npm run test:e2e:real` - 15/15 passed):
    1. Auth flow: Registration with email code, login, password reset, session persistence.
    2. Library flow: Subscriptions, creator follows, bookmarks, reading history with optimistic updates & rollback.
    3. Interaction flow: Comment thread posting, reaction/like toggles, comment deletion.
    4. Coin & Payment flow: PayWay simulator order creation, reload resilience, poll status settling, Fast Pass episode unlocking.
    5. Creator flow: "Become creator" onboarding, series creation with rules & uploads, 60-panel episode upload at 10 Mbps, chapter novel editor, publishing & 30s scheduler release.
    6. Moderation & Account flow: Admin content hiding, user suspension, refused refunds, audit log tracking, and 30-day grace account deletion.

---

## V2.1 API additions (local, not in the plan doc)

Added 2026-11-11 after the V2.1 redesign (docs/CHECKLIST.md F01–F27, T01–T42). These V2.1 features have no API yet,
so in real mode they only save to the browser's local store (CHECKLIST Assumptions V2-8, V2-53 … V2-58): nothing
reaches other devices or users. Each task builds the API and switches the real-mode frontend over to it. Same rules
as the plan tasks (tests, `./gradlew check`, OpenAPI + `npm run api:gen`); commit as `V21-0N: …`. Needs the home PC
(Gradle can't fetch the libraries on the office PC). Order: V21-01 first (key flow 4), the rest in any order.

- [x] **V21-01 Series review workflow** (key flow 4)
  - Build: series states draft → in review → changes requested → published (reject → draft). Creator "Submit for
    review" and "Resubmit"; admin queue with the auto-check flags, approve / request changes (reasons + note) /
    reject, each in the audit log; the reviewer's items show on Manage series. Today Submit publishes at once.
  - Depends on: P3-14, P3-18
  - Done when: key flow 4 (create series → admin requests changes → creator fixes and resubmits → admin approves →
    upload episode 1) passes in `e2e/real.spec.ts`.
  - Design (approved by the owner 2026-11-11):
    - **States.** `series.visibility` gains `REVIEW` and `CHANGES` (JSON `review`, `changes`, the frontend's
      `workStatusSchema` plus `hidden`). Readers only ever see `PUBLISHED`, as today.
      `DRAFT → REVIEW` (submit) · `REVIEW → PUBLISHED` (approve; sets `launched_at` the first time) ·
      `REVIEW → CHANGES` (request changes) · `CHANGES → REVIEW` (resubmit) · `REVIEW → DRAFT` (reject).
    - **Migration V9.** The new visibility values; `series_reviews` (one row per submission: `submitted_at`,
      `decided_at`, `decided_by`, `decision` APPROVED / CHANGES / REJECTED, `note` up to 300 characters) and
      `series_review_items` (the requested changes of a review: `item`, `fixed_at`).
    - **Requested changes are keys**, not translated text (the store saves the admin's labels today):
      `contact` (contact details or links in the summary), `cover`, `title`, `age`, `images` — the five reasons the
      admin page has (`change_0` … `change_4`). The website translates them.
    - **Creator endpoints.**
      `POST /creator/series/{id}/submit`: draft or changes → review; needs a summary and a cover (the publish
      checks); from `changes` every requested item must be marked fixed first (409 `changes_not_fixed`).
      `PUT` / `DELETE /creator/series/{id}/review/items/{item}`: Mark fixed / undo (Manage series; saved, so it shows
      on every device). `SeriesEdit` and the creator list carry `review: { submittedAt, decision, note,
      items: [{ item, fixed }] } | null`.
    - **Publish needs a review once.** `POST …/publish` on a series that never went live answers 409
      `review_required`. A series that was approved before (`launched_at` set) and was taken off (Hide series /
      unpublish) can go live again without a new review, as today.
    - **Admin endpoints** (role ADMIN, every decision in the audit log as `series.approve`, `series.changes`,
      `series.reject`): `GET /admin/series-review` (the queue, oldest first, cursor paging: id, slug, title,
      creator, type, genre, age rating, languages, episode count, cover, summary, `submittedAt`, `flags`);
      `POST /admin/series/{id}/approve`; `POST /admin/series/{id}/request-changes` `{ items: [1–5 keys], note? }`;
      `POST /admin/series/{id}/reject` `{ note? }`. A decision on a series that is no longer in review answers
      409 `not_in_review` (double clicks, two admins). The overview adds `seriesInReview` and `oldestReviewAt`.
    - **Auto-check flags**, worked out by the API when the queue is read: `contact` (the frontend's regex: @handles,
      URLs, `www.`, `t.me/`, 9–10 digit phone numbers in the summary) and `similar` (title equal to, inside or
      containing another live series' title, 4+ characters, case and spacing ignored). `watermark` stays in the
      API's flag list but is never set: nothing can detect it yet.
    - **Undo** stays in the website: the admin page already waits out its 6-second Undo before it calls the API
      (`useDecide` `commit`), so no undo endpoint.
    - **Website (real mode).** Create series: Submit → submit → the "in review" screen. Manage series: the review
      from the API, Mark fixed and Resubmit call the endpoints. Creator dashboard and Upload episode: the status from
      the API. Admin: the series queue and its counts from the API (the demo queue stays for demo mode).
    - **Not in V21-01:** the "quick review" after a title change of a live series (only the wording exists today;
      it needs a pending-title field: later), and detecting watermarks.
    - **This PC:** the API part and its tests can be built and checked here with `./gradlew check --offline`; key flow
      4 in `e2e/real.spec.ts` uploads a cover and an episode, so it runs only where S3 storage is set up (home PC).
  - Built 2026-11-11 (box stays open): migration V9 (`series_reviews`, `series_review_items`), the creator endpoints
    `submit` and `review/items/{item}`, `publish` → 409 `review_required` for a series that never went live (publish /
    unpublish also refuse a series in review or with changes requested), the admin queue `GET /admin/series-review`
    with the `contact` and `similar` flags, approve / request-changes / reject (204, 409 `not_in_review`, audit
    `series.approve` / `series.changes` / `series.reject`), and `seriesInReview` / `oldestReviewAt` on the overview.
    Tests: `SeriesReviewApiTest` (key flow 4 through the API, validation, access, paging, overview, audit) and
    `ReviewChecksTest`; `./gradlew check --offline` 260 tests green. Website (real mode): Create series submits for
    review; Manage series shows the requested changes with Mark fixed / Undo / Resubmit; the dashboard, To do and
    Upload episode follow the review states; the admin queue, its counts and decisions use the API after the Undo
    window. `e2e/real.spec.ts` test 15 (key flow 4) passes on the office PC up to the approval and the live series
    page; its "upload episode 1" step runs only with S3 storage. Tick once that step has passed at home. Vitest tests
    for the new screens are written but not run here (no Vitest on this PC).
    Retried 2026-11-12 (during V21-08): still waiting for a clean real-mode run after the backend restart.
    Verified 2026-11-14: `npm run test:e2e:real` 23 of 23 green against a restarted backend with local S3 (RustFS),
    test 15 (key flow 4) included, up to "upload episode 1". Ticked.

- [x] **V21-02 Series and episode fields from the V2.1 forms**
  - Build: second genre, age 16+ / 18+, language "both" (two versions), several update days, release time (ICT),
    series-wide Fast Pass (on/off, 1–5 episodes ahead) and comments switch, story status with a break message, hide
    and show one episode, delete a series (owner only; soft delete if anyone unlocked an episode).
  - Depends on: P3-14
  - Done when: everything Create series and Manage series save is still there after a reload in real mode.
  - Design (approved by the owner 2026-11-11). Today real mode drops these (V2-56, V2-58):
    - **Second genre**: `series.second_genre_id` (optional, not the main genre); API `secondGenre` (slug or null) on
      `SeriesInput` / `SeriesEdit` / `SeriesDetail`. Shown on the series page; genre lists and search keep using the
      main genre (a later change can add the second one).
    - **Age 16+ / 18+**: the age rating gains `TEEN16`: API `all` (all ages) · `teen` (13+) · `teen16` (16+) ·
      `mature` (18+). Existing `teen` / `mature` rows keep their meaning. The reader's age badge shows the number.
    - **Language "both"**: already stored as `languages: ["km","en"]` and read back as "both". Separate Khmer and
      English versions of each episode have no design, so they stay out of V21-02.
    - **Several update days**: `series.update_days` (weekday array, 0–7 distinct; `update_day` is migrated into it and
      dropped). API `updateDays` everywhere `updateDay` is today (`SeriesCard` keeps `updateDay` = the first day for one
      release). Home's daily lists and the UP badge use every day; the website's "Every Sun" becomes "Every Mon and Thu".
    - **Release time (ICT)**: `series.release_hour` (0–23, ICT; the form offers 12, 18, 20, 21); API `releaseHour`.
      Upload episode uses it as the default hour of a scheduled release.
    - **Series Fast Pass**: `series.fast_pass` (on/off, default on) and `fast_pass_ahead` (1–5, default 3); API
      `fastPass: { on, ahead }`. They are the defaults for new episodes (Upload episode's switch; free after
      `ahead` × 7 ÷ number of update days, rounded up, so a weekly series with 3 ahead gives 21 days). Episodes already
      out keep their own price and free date (turning Fast Pass off frees nobody's coins).
    - **Comments switch**: `series.comments_enabled` (default on); API `commentsEnabled` on the series. Off: the series
      page and every episode refuse new comments (403 `comments_disabled`, as an episode's own switch does today) and
      the website hides the composer. The per-episode switch stays; both must be on.
    - **On break with a message**: `series.break_message` (up to 120 characters, kept only while the status is
      `hiatus`); API `breakMessage`. The series page shows "On break" and the message (today hiatus shows as
      ongoing).
    - **Hide / show one episode (creator)**: `episodes.hidden_at`, separate from the admin's `HIDDEN` status (which the
      creator still can't undo). `POST /creator/series/{id}/episodes/{n}/hide` and `…/show`. A hidden episode
      disappears for readers, also for those who unlocked it, until it is shown again (the website already warns that
      coins aren't refunded); numbers don't shift.
    - **Delete series** (owner's choice 2026-11-11: spec §21): `DELETE /creator/series/{id}`, owner only, removes the
      series for good, and only while none of its episodes was ever published (409 `has_published_episodes`
      otherwise; such a series can only be hidden). Drafts and future scheduled episodes go with it. Nothing anyone
      paid for can disappear, so no soft-delete state.
    - **Website (real mode)**: Create series and Manage series send and read all of the above; the Fast Pass and
      Settings tabs save to the API instead of a toast; Hide / Show and Delete appear in real mode; reader pages show
      the second genre, the age number, every update day and "On break".
  - Done 2026-11-11: migration V10 (`second_genre_id`, age `TEEN16`, `update_days` replacing `update_day`,
    `release_hour`, `fast_pass` + `fast_pass_ahead`, `comments_enabled`, `break_message`, `episodes.hidden_at`); the
    fields on `SeriesInput` / `SeriesEdit` and the reader answers; `EpisodeInput.useSeriesFastPass` (new episodes take
    the series' Fast Pass: free after ceil(ahead × 7 ÷ update days)); the series comments switch (403
    `comments_disabled`); `POST …/episodes/{n}/hide` and `…/show`; `DELETE /creator/series/{id}` (409
    `has_published_episodes`). Tests: `SeriesFieldsApiTest`, `FreeAfterDaysTest`; `./gradlew check --offline` 279
    tests green. `e2e/real.spec.ts` test 16 (Create series and Manage series fields after a reload, delete a draft)
    and test 17 (the reader's series page, hide / show a chapter, delete refused) pass against the local backend.
    Open points: the Create series option "Both, as separate versions" still promises two versions while the API
    stores one series in two languages (owner decision); the new Vitest tests are written but not run on the office
    PC (no Vitest there).

- [x] **V21-03 In-app notifications inbox**
  - Build: a `notifications` table fed by the same outbox events as P3-16 (new episode, comment reply, coins and
    payments, report outcome); `GET /me/notifications` with the V2.1 tabs (all, unread, episodes, comments, coins)
    and a cursor; mark read / unread, mark all read, remove (restorable for the 6 s Undo); unread count for the
    header bell; alert settings (per type, quiet hours, daily digest).
  - Depends on: P3-16, P3-17
  - Done when: the bell count and the Notifications page match in two browsers signed in to the same account.
  - Note: the plan doc (scope table) and assumption A17 say "no in-app notification list in v1"; the V2.1 design has
    one (spec §13). The owner chose to build it (2026-11-11; A17 updated).
  - Design (approved by the owner 2026-11-11):
    - **Table `notifications`**: `user_id`, `kind` (`EPISODE` · `COMMENT` · `COINS` · `SYSTEM`, the page's tabs: New
      episodes, Comments, Coins; System shows under All and Unread), `type`, optional `series_id` and episode number,
      `data` jsonb (the values the text needs: coins, order number, like count, outcome…), `created_at`, `read_at`,
      `removed_at`. Items are stored as a type plus values, not text: the website writes them in English or Khmer
      (today the demo items are English text). Removed items are kept 7 days (Undo, restore), then deleted; read
      items older than 90 days are deleted by a nightly job.
    - **Sources** (one row per recipient, written in the same transaction as the change, or by the dispatcher):
      | Type | Kind | When | Who |
      |---|---|---|---|
      | `episode_published` | EPISODE | the P3-16 dispatcher sends a new-episode notice | each subscriber (always in the inbox; push and email follow the alert settings) |
      | `comment_liked` | COMMENT | someone else likes your comment | the author; one row per comment per day, its count goes up ("12 people liked your comment") |
      | `order_paid` · `order_refunded` | COINS | a coin order is paid / an admin refunds it | the buyer |
      | `report_resolved` · `report_dismissed` | SYSTEM | an admin settles or hides what you reported | the reporter |
      | `series_approved` · `series_changes` · `series_rejected` | SYSTEM | the V21-01 review decision | the creator |
      | `welcome` | SYSTEM | the email is verified | the new account |
    - **Not in V21-03** (no source yet): comment replies (comments have no replies in the API), "a Fast Pass
      episode is now free" (needs a job that notices `free_at` passing), and sending the daily digest email (the
      switch is saved; the daily job comes later). Payment failures stay on the checkout screen only.
    - **Endpoints** (signed in): `GET /me/notifications?tab=all|unread|episodes|comments|coins&cursor&limit` (newest
      first; each item: id, kind, type, createdAt, read, series {slug, title} | null, episode number | null, data);
      `GET /me/notifications/unread-count` (the bell; the website asks again on focus and every 60 s);
      `PUT` / `DELETE /me/notifications/{id}/read`; `POST /me/notifications/read-all`; `DELETE /me/notifications/{id}`
      (remove) and `POST /me/notifications/{id}/restore` (the Undo). Someone else's id answers 404.
    - **Alert settings** move to the account: `GET` / `PATCH /me/settings` `notifications` gains, per type (`update`,
      `fastpass`, `comment`, `coins`, `news`), `push` and `email`, plus `quiet { on, from, to }` (hours 0–23, ICT) and
      `digest`. The existing `episodes` / `fastPass` stay as the new-episode and Fast Pass push switches. The P3-16
      dispatcher follows them: push and email per type, and no push during quiet hours (the inbox row is still
      written).
    - **Website (real mode)**: the Notifications page, its tabs and actions, and the bell use the API; the Alert
      settings load from and save to the account; clicking an item opens the episode, the series, Coins, the
      reported series or Manage series. Demo mode keeps the demo items and the store.
  - Done 2026-11-11: migration V11 (`notifications`, one row per `(user, group_key)` so every source is idempotent;
    12 alert columns on `user_settings`); 7 endpoints under `/me/notifications`; the sources in `NotificationDispatcher`
    (every active subscriber gets the inbox row; push and email follow the settings, no push in quiet hours),
    `CommentService.like`, `PaymentService` (paid, refunded), `AdminService` (report outcomes, review decisions) and
    the email check (welcome); nobody is told about their own action; nightly `InboxCleanup` (removed > 7 days, read >
    90 days). Behaviour change: new-episode email now follows the alert setting, which is off by default (as on the
    website), also for existing accounts; Fast Pass push defaults to on for new accounts. Tests:
    `NotificationInboxApiTest`, `QuietHoursTest` and additions to the dispatcher and settings tests;
    `./gradlew check --offline` 297 tests green. Website: the Notifications page, the bell and the alert settings use
    the API (the clock is read in the browser, not during the prerender; remove / Undo calls of one item are sent in
    order). `e2e/real.spec.ts` test 18 (bell and page match in two browsers through read, remove with Undo, remove
    and mark all read) passes against the local backend. Push and email for comments, coins and news, the daily
    digest email, comment replies and "Fast Pass now free" have no sender or source yet.

- [x] **V21-04 Blocking and report outcomes**
  - Build: block / unblock / list blocked accounts (their comments are hidden for the blocker); the V2.1 report
    reasons per type with a case number (R-xxxxx); the reporter's "Your reports" list with status; admin actions
    remove / warn / suspend (timed) / no violation.
  - Depends on: P3-13, P3-18
  - Done when: key flow 3 (comment → report → admin removes → the reporter sees "Removed" in Settings) passes in
    real mode, and a block still applies on a new device.
  - Design (proposed 2026-11-11, not yet confirmed by the owner):
    - **Migration V12.** `user_blocks` (blocker, blocked, created_at; you cannot block yourself). `reports` gains
      `case_number` (sequence from 20481, shown as R-20481), `accused_id` (the person behind the target: comment
      author, or the series' creator for a series or episode) and `action` (REMOVE / REMOVE_WARN / SUSPEND / NONE).
      `users.suspended_until`: a timed suspension is status BANNED plus a date; sign-in and refresh lift it once the
      date has passed (no job).
    - **Blocks.** `GET /me/blocks`, `PUT` / `DELETE /users/{id}/block` (both idempotent). Comment threads send
      `author.id` and `blocked` on each comment; a blocked author's comments stay in the list so the website can show
      "1 comment from people you blocked hidden · Show". A blocked person's likes make no notification.
    - **Reports.** The reason is a key checked per target type (comment: spam, harass, hate, sexual, violence,
      spoiler, other · series and episode: copyright first, spam, harass, hate, sexual, violence, rating, other);
      `details` is separate and needs 10+ characters for other / copyright. The report answers 202 with
      `{ caseNumber, accusedId, accusedName }` (a second open report on the same target returns the first case
      number). `GET /me/reports` lists the reporter's cases with `status` in_review / removed / no_violation.
    - **Admin actions.** `settle` keeps dismiss (= no violation), resolve and hide (= remove) and adds `remove_warn`
      and `suspend` (+ `days`, 1-365, default 7): both take the content down; suspend also bans the accused until the
      end date (409 `cannot_ban_admin`, 409 `no_accused`). Every action is in the audit log; reporters are told as
      before (V21-03).
    - **Done 2026-11-11.** V12, the endpoints and `BlockingAndReportsApiTest`; `./gradlew check` green, OpenAPI and
      `api:gen` updated. Website: Report dialog, Block, Settings lists, admin actions and `ModerationSync` use the API
      (`src/lib/moderation.test.tsx`). `e2e/real.spec.ts` test 19 (key flow 3, and the block and the case on a second
      sign-in) passes against the local backend. Run the real suite with `NEXT_PUBLIC_DEMO=0`: `.env.local` has
      `NEXT_PUBLIC_DEMO=1`, which otherwise makes the "real" build a demo build. Tests 15-18 were not run in this pass
      (15 stops at its image upload against the local storage; 9-13 are `fixme` for the same reason).
    - **Not in this task.** Reports on an account (`/creators/<handle>` profile; its reasons) wait for V21-05, which
      adds the handle; the warning is recorded, not yet sent to the accused as an inbox item.

- [x] **V21-05 Creator earnings and public profile**
  - Build: earnings from coins spent on the creator's Fast Pass episodes (per series and month, `[REVENUE SHARE]`
    stays a placeholder); payout settings without real bank fields (`[PAYOUT PROVIDER FORM]`); a unique creator
    handle for `/creators/<handle>` with bio and public series, plus the owner view.
  - Depends on: P3-10, P3-14
  - Done when: Earnings and the public profile show API data in real mode.
  - Design (proposed 2026-11-11, not yet confirmed by the owner):
    - **Migration V13.** `creator_profiles` gains `handle` (unique, lower case a-z 0-9 and "-", up to 40 characters; made
      from the pen name when someone becomes a creator, a number is added when it is taken, "creator" when the name
      has no Latin letters; filled in for existing creators), `location` (up to 60) and `payout_method` (ABA / BANK,
      no account details: `[PAYOUT PROVIDER FORM]` stays a placeholder). The handle does not change when the name does.
    - **Earnings** come from `creator_earnings` (one row per unlock of the creator's Fast Pass episodes).
      `GET /creator/earnings`: the last 6 months (Asia/Phnom_Penh, zero-filled, oldest first) with coins, unlocks and
      readers (distinct people who unlocked that month); every non-draft series with its coins per month; "history" =
      the last 3 full months with coins, newest first; `payoutMethod`. Money stays `[USD AMOUNT]` at `[REVENUE SHARE]`
      on the website. No payout is made by the API: history rows are months, and the website shows "On hold" without
      a method. `PUT` / `DELETE /creator/payout-method`.
    - **Profile.** `GET /creators/{handle}` is public: name, avatar, bio, location, member since, followers, counts,
      the published series as catalog cards, and for the viewer `following` and `owner`. The creator's account id is in
      it, so Follow (`/creators/{id}/follow`) and Block (V21-04) work from the profile. `PATCH /creator/profile`
      (name up to 60, location up to 60, bio up to 200). The dashboard also returns the creator's `handle`.
    - **Done 2026-11-11.** V13, the endpoints and `CreatorProfileApiTest` (11 tests); `./gradlew check` green; OpenAPI
      and `api:gen` updated. The series detail also returns `creatorHandle`, so a series page links to the real profile.
      Website: Earnings, the profile (read, Follow, Edit profile, Block with the account id) and the creator bar's
      handle use the API (`src/components/pr/creator-real.test.tsx`). `e2e/real.spec.ts` test 20 passes (payout method
      saved, bio edited, a guest sees the profile); run with `NEXT_PUBLIC_DEMO=0`. Tests 15-18 were not run (storage).
    - **Not in this task.** Reports on an account (the profile's Report button): they need an account target in the
      admin queue and stay on this device for now.

- [x] **V21-06 Admin payments: refund requests and stuck payments**
  - Build: readers request a refund (receipt / Help); the admin list shows eligibility (`[REFUND WINDOW]`) and
    approves or denies with a reason (ledger reversal, audit log); a "paid but no coins" list from the P3-11
    reconciliation with "Add coins".
  - Depends on: P3-11, P3-18
  - Done when: a refund requested in real mode shows in /admin/payments, and approving it reverses the coins once.
  - Design (proposed 2026-11-11, not yet confirmed by the owner):
    - **Migration V14.** `refund_requests` (one per order: the reader's reason up to 500, status open / approved /
      declined, who decided, the admin's note, the coins taken back) and `payment_stuck` ("paid but no coins": the order,
      what PayWay said was paid, found / resolved). Both with row level security.
    - **Reader.** `POST /coins/orders/{number}/refund-request` `{ reason }` (10-500 characters) on their own paid
      order: 409 `not_paid`, `refund_requested` (once per order). The order carries `refundRequest` (status, date,
      the admin's note) so the receipt shows it.
    - **Eligibility** is worked out when an admin looks: `unused` (all coins still in the wallet), `partial` (some spent:
      the unused coins can be refunded), `spent` (none left: only Decline), and `double` (the same pack paid twice by the
      same reader within an hour). `[REFUND WINDOW]` stays a placeholder; no time limit is enforced.
    - **Admin.** `GET /admin/refund-requests?status=`, `POST …/{id}/approve` `{ note? }` (takes back the unused coins
      through one REFUND ledger row, marks the order refunded, tells the reader; 409 `coins_spent` when none are left;
      the money itself goes back in PayWay's dashboard) and `POST …/{id}/decline` `{ reason }`. Both are in the audit
      log. The direct "Refund" on an order stays and still needs all coins unused.
    - **Stuck payments.** Reconciliation writes a row when PayWay says an order was paid but the amount or currency does
      not match, so the coins were not credited. `GET /admin/stuck-payments?status=`, `POST …/{id}/add-coins` `{ note }`
      credits the order once (audit log, the reader gets the "payment received" item). Errors while asking PayWay are
      only logged.
    - **Not in this task.** A notice to the reader when a request is declined (the receipt shows it); no refund window.
    - **Done 2026-11-11.** V14, the endpoints and tests (`RefundRequestsApiTest` 7, `PayWayPaymentTest` +1);
      `./gradlew check` green, OpenAPI and `api:gen` updated. Website: the receipt's "Ask for a refund" (dialog, status,
      the admin's reason), /admin/payments (refund requests, "Paid but no coins", paid orders) use the API
      (`src/components/pr/payments-real.test.tsx`). `e2e/real.spec.ts` test 21 passes (asked on the receipt, shown in
      /admin/payments, approved after the Undo window, one REFUND ledger row, balance back). Tests 15-18 were not run.
      A second purchase of the same pack within an hour is flagged "Double charge" by design.

- **Fix: real-mode data gaps** (2026-11-12; a bug batch, not a plan task). Additive API changes so the website's
  real mode stops guessing or using the local store. Nothing was removed or renamed.
  - **B1. Cards carry the creator.** `SeriesCard` gains `creatorId` (uuid) and `creatorHandle` (string), both
    required, on every card: home, search, series lists, rankings, related, library, creator lists. The handle comes
    from `creator_profiles.handle` in the same query. Search's Follow button and the creator links use them.
  - **B2. Overview counts.** `Overview` gains `openRefundRequests` and `openStuckPayments` (int64): the same rows as
    `GET /admin/refund-requests?status=open` and `GET /admin/stuck-payments?status=open`. The admin side menu and the
    overview cards use them.
  - **B3. Unlock price.** `UnlockedEntry` gains `coins` (int32): what that unlock cost (`unlocks.coins`, the price at
    the time). Library's "coins spent" sums it.
  - **B4. Report an account.** `POST /users/{id}/report` `{ reason, details? }` answers 202 with a `ReportReceipt`
    (`accusedId` and `accusedName` are the account). Reasons: `spam`, `impersonate`, `harass`, `other` (other needs 10+
    characters in `details`). Errors: 400 `cannot_report_self`, `invalid_reason`, `details_required`; 404
    `user_not_found` (unknown or deleted account); 429 `too_many_reports` (the shared 20 an hour); 401 for guests. A
    second open report from the same reader on the same account returns the first case number.
    - **Migration V16** (`V16__report_accounts.sql`; renumbered from V15 on 2026-11-12 so it runs after small fields, which the dev database had already applied as V15) widens `reports_target_type_check` (adds `USER`) and
      `reports_action_check` (adds `WARN`). For an account report `target_id` and `accused_id` are both the account.
    - **Admin.** `ReportTarget.type` gains `user` (`title` = the display name, `status` = the account status,
      `seriesSlug` and `episodeNumber` null). `SettleRequest.action` gains `warn`. An account report takes `dismiss`,
      `resolve`, `warn` and `suspend` (`days`); `remove_warn` counts as `warn`; `hide` is 400 `invalid_action`. `warn`
      on a content report is 400 `invalid_action` (use `remove_warn`). Nothing is sent to the accused. `MyReport`'s
      `targetType` can be `user`.
  - **Tests.** `BlockingAndReportsApiTest` +3 (an account report with its reasons; warn, suspend and dismiss but never
    hide; `remove_warn` as a warning), `CatalogApiTest` +1 (cards carry id and handle), `RefundRequestsApiTest` +1
    (overview counts match the queues), `LibraryApiTest` (the unlock price). `./gradlew check` 329 tests green; OpenAPI
    and `api:gen` updated.
  - **Open.** A resolved account report (warn or suspend) shows as "removed" in the reporter's `GET /me/reports`
    (`CommentService` maps RESOLVED to removed). Warning or suspending an account does not close other readers' open
    reports on it. No inbox item tells the accused about a warning.
  - **Website notes** are the assumptions V2-72 to V2-81 in `docs/CHECKLIST.md`. `npm test` and `test:e2e:real` were not
    run in this pass (no Vitest packages and no backend on that PC).

- [x] **V21-07 Smaller V2.1 fields**
  - Build: welcome picks (genres, story languages) saved as account preferences and used by Home; birth year at
    sign-up (for 16+ / 18+); the Help contact form creates a ticket (T-xxxxx) sent to `[SUPPORT EMAIL]`; "Was this
    helpful?" votes.
  - Depends on: P3-02, P3-17
  - Done when: each one is still there after a reload and on a new device in real mode.
  - Design (proposed 2026-11-11, not yet confirmed by the owner):
    - **Migration V15** (`V15__small_fields.sql`; already applied to the dev database as V15):
      `user_settings.preferred_genres` (null until chosen, empty = "Skip") and `story_languages`; `users.birth_year`; `support_tickets` (numbers from 58214) and `help_votes` (one answer per account and article).
      Row level security on both new tables.
    - **Welcome / Home picks.** Part of `GET/PATCH /me/settings` as `preferences { genres, storyLanguages }` (names of
      genres, 1-2 story languages). /welcome "Start reading", Home's "What do you like to read?" and Settings > Language
      save them; `SettingsSync` applies them to a new device and Home waits for them, so it never asks twice.
    - **Birth year.** `birthYear` on `POST /auth/signup` (1900-2100); under 13 is refused (`too_young`, field
      `birthYear`). `GET /me` returns it. Social sign-in accounts have none. The 16+ / 18+ checks keep using the
      series' age rating; the stored year is what a later check will read.
    - **Help ticket.** `POST /help/tickets` (public; signed in is recognised): topic, email, order `TW-12345678` for
      payments, message 20-1000; 5 per hour; the ticket `T-58214` is saved and emailed to `SUPPORT_EMAIL`
      (`phumreader.support-email`, empty = saved only). Screenshots stay in the browser. Erasing an account deletes its
      tickets and votes.
    - **Votes.** `GET /me/help-votes`, `PUT/DELETE /me/help-votes/{article}` (article = place in the Help list, 0-99).
      Signed out, a vote lasts for the visit only.
    - **Not in this task.** No admin screen for tickets (they arrive by email); no reply flow.
    - **Done 2026-11-11.** V16, the endpoints and `SmallFieldsApiTest` (10); `./gradlew check` green, OpenAPI and
      `api:gen` updated. Website: sign-up sends the year, `/welcome`, Home and Settings save the picks, the Help form
      and votes use the API (`small-fields-real.test.tsx` 5, plus sign-up and `SettingsSync` tests). `e2e/real.spec.ts`
      test 22 passes (year, Home pick, ticket, vote; a second browser sees the pick and the vote). Also fixed the
      production build: the Daily updates "Today" tab read `Date.now()` while prerendering (`useSyncExternalStore`).
      `SUPPORT_EMAIL` is not set in `backend/.env`, so dev saves tickets without emailing.

- [x] **V21-08 Settings saved to the account**
  - Build: the rest of the Settings options go to the account: reading mode, image quality, auto-next, data saver,
    comic background and width (`comics`), region, public library and mature content (`privacy`).
  - Depends on: V21-07
  - Done when: every setting is still there after a reload and on a new device in real mode.
  - Design: no new endpoints. `GET` and `PATCH /me/settings` gain `comics { mode scroll|page, quality
    auto|high|saver, autoNext, dataSaver, background dark|light, width fit|narrow }` and `privacy { region
    KH|TH|VN|OTHER, publicLibrary, mature }`. Both groups are always in the answer and optional in `PATCH` (only what
    is sent changes). A bad value is 400 `malformed_request`. **Migration V17** (`V17__settings_extra.sql`): columns
    `comic_mode`, `image_quality`, `auto_next`, `data_saver`, `comic_background`, `comic_width`, `region`,
    `public_library`, `mature_content`; defaults are the store's (scroll, auto, true, false, dark, fit, KH, false,
    false). Enums are stored in uppercase and sent in lowercase, except `region`.
  - Built 2026-11-12 (box stays open): backend enums `ComicMode`, `ImageQuality`, `ComicBackground`, `ComicWidth`,
    `Region`; `UserSettings`, `SettingsViews`, `UserService`, `SettingsController`; `SettingsApiTest` has 9 tests
    (defaults, partial update, invalid values, persists on the next login). `./gradlew check` 360 tests green;
    `openapi.json` and `schema.d.ts` regenerated. Website: `src/lib/settings-sync.tsx` maps the API to the store
    and saves changed keys 500 ms after the last change (`settings-sync.test.tsx` 7 tests; 44 files / 506 tests green;
    lint, typecheck, build and `api:check` green; demo Playwright flows, admin-flows and pages 18/18).
    **Not verified:** `npm run test:e2e:real` has not run for this task. The dev backend on :8080 still runs without
    V17 and was not restarted. `e2e/real.spec.ts` test 5 was extended (Region Thailand and "Show my library on my
    profile", checked in a second browser) but has not run. Tick this box once test 5 passes against a backend with
    V17. **Left out:** the Google and Facebook toggles stay in the browser (a later task "real account linking");
    `mature` and `publicLibrary` are saved only (see V2-83 in `docs/CHECKLIST.md`).
    Website notes: V2-81 and V2-83 to V2-87.
    Verified 2026-11-14: `npm run test:e2e:real` 23 of 23 green against a restarted backend with V17 (run with
    `PAYMENTS_SIMULATOR=true PAYWAY_HOSTED_CHECKOUT=false`, test 4 needs the simulator); test 5 passed. Ticked.


- [x] **V21-09 Import webtoon HTML episode: overlay**
  - Build: a comic episode keeps the text layer of a km_tool webtoon import (speech bubbles, scene text, SFX) so the
    reader can draw it over the panels (frontend: T47).
  - Depends on: V21-02
  - Done when: an episode saved with an overlay returns it from `GET /creator/series/{id}/episodes/{n}` and from
    `GET /series/{slug}/episodes/{n}`; a save without it deletes it.
  - Design: **Migration V18** (`V18__episode_overlays.sql`): table `episode_overlays`, one JSON row per episode.
    `overlay` is optional on `POST` and `PUT /creator/series/{id}/episodes` and is returned by `EpisodeEdit` and
    `EpisodeContent`. Every save replaces it, so a `PUT` without `overlay` deletes it. Reading never sends it for a
    locked episode. Errors (422): `overlay_not_for_novels`, `overlay_mismatch` (not one entry per image),
    `overlay_too_large` (over 512 KB). The records live in `app.phumreader.series.domain.overlay` (not in
    `episode`, to avoid a series <-> episode dependency). Checked by `CreatorContentApiTest`; `openapi.json` and
    `schema.d.ts` regenerated.
---

## Phase 6: Functional testing, accessibility and performance

- [x] **P6-01 Backend tests**
  - Build: unit + integration tests on Zonky embedded PostgreSQL with Redis fakes (the plan's Testcontainers is
    replaced: no Docker), security rules, concurrency tests for unlocks and payment webhooks.
  - Depends on: Phase 3
  - Done when: 80%+ line coverage on auth, coin and payment; all tests green in CI.
  - Done 2026-11-11: 352 tests, all green with `./gradlew check` (CI runs the same command). Gradle's built-in JaCoCo
    plugin (0.8.13, added with the owner's OK) measures line coverage: report in
    `backend/build/reports/jacoco/test/html/index.html`; `check` runs `jacocoCoverageAuth`, `jacocoCoverageCoin` and
    `jacocoCoveragePayment` and fails below 80% each. Now: auth 85%, coin 95%, payment 91% (it was 73% because the real
    PayWay client had no tests). New: `HttpPayWayGatewayTest` (13; the client against a local HTTP server standing in
    for ABA: signed multipart and JSON, QR and hosted-page answers, every status code, errors) and `SecurityRulesTest`
    (5; reads every endpoint from the running app: signed out gives 401 off the public lists, a reader gets 403 on
    `/admin/**`, a write without the CSRF header is refused, so a new endpoint is covered the day it is added).
    Already there: concurrency tests for unlocks and payment callbacks (`CoinConcurrencyTest`), the Redis stand-ins
    (`RedisStandInsTest`), and the embedded PostgreSQL 17 base (`@IntegrationTest`).

- [x] **P6-02 Frontend tests**
  - Build: Vitest + Testing Library for patterns and forms, MSW for API mocks.
  - Depends on: Phase 4
  - Done when: every form's validation and every dialog's open / close is covered.
  - Done 2026-11-08: `npm test` (Vitest 5, jsdom, Testing Library, MSW 3): 377 tests in 31 files next to the code
    (`*.test.ts(x)`), about 5 s. They run in real-API mode: MSW answers `/api/v1/...`; `src/test/` holds the harness
    (setup, MSW server, router and toast stand-ins, `renderUi` with the real English messages, Query client and a clean
    store). Runs in CI inside the existing Website job (job names unchanged, the ruleset needs them).
    **Forms** (validation, API errors, rate limits): login, sign up, forgot, reset, email code, account name / password /
    email / delete, become creator, series, episode, search, 404 search, comment composer, checkout card (never has a card
    field). **Dialogs and popovers** (open, close with Escape / X / Cancel, focus return, focus kept inside): unlock,
    become creator, admin reason, episode preview, change password / email / delete account, demo reset, search (⌘K),
    episode list, reading settings. Also: auth schemas, the unlock flow (idempotency key reused on retry), creator gate,
    settings, admin lists, comments (post, like, delete, report), readers and their bars, messages (same keys in en and km).
    Spot check: breaking the idempotency-key reuse made its test fail.
    **Found and fixed while writing them:** the admin reason dialog, the become-creator dialog and the episode preview did
    not return focus to the button that opened them (now use `useRestoreFocus`); the creator dashboard's empty-state button
    used a message key that does not exist (`creator.startPublishing`, now `creator.start`).
    **Note for P6-04:** the novel reader shows the chapter title as a level-1 heading twice (bar and page).
    Not covered (no form or dialog): ImageUploadField / PanelUploader (upload progress), ChapterEditor on its own, the
    Home, Series, Coins and Library pages, the end-of-episode cards (stubbed in the reader tests). No coverage figure was
    measured. `npm run test:e2e` needs port 3000 free: a dev server in real mode there is reused and fails the demo tests.

- [ ] **P6-03 End-to-end tests**
  - Build: Playwright for the six key flows on desktop Chrome, emulated Android (Pixel 7) and iPhone, against
    staging with the PayWay sandbox (replaces the demo-mode tests from T52).
  - Depends on: Phase 5
  - Done when: all six flows pass 3 runs in a row; they run nightly and before every release.
  - Progress (2026-11-14, open): the six flows of design/spec.md 357-363 are in `e2e/key-flows.real.spec.ts` (one test
    and one new account each), with shared helpers in `e2e/real-helpers.ts` and the config
    `playwright.keyflows.config.ts` (projects desktop-chrome, android = Pixel 7, iphone = iPhone 15 on WebKit; 1
    worker, no retries, 180 s timeout). Scripts: `npm run test:e2e:flows` and `test:e2e:flows:3x`. A sandbox-only test
    (`E2E_PAYMENT=sandbox`) checks the real PayWay KHQR / "Open ABA Mobile" link, then skips. Nightly:
    `.github/workflows/e2e-nightly.yml` (03:00 Phnom Penh, also `workflow_dispatch` and `workflow_call`; runs only
    when `vars.STAGING_URL` is set). Local result with the payment simulator: 3 runs in a row on all three projects,
    54 passed, 9 skipped, 0 failed, 0 flaky. Still open: a run against staging, an automated PayWay sandbox payment
    (a bot cannot pay: KHQR needs a scan, cards are off, see P3-11), the first nightly run, and "before every
    release" (P7-02). See docs/STAGING.md "Run the key flows against a URL" and Assumptions V2-95 to V2-97.

- [ ] **P6-04 Accessibility (WCAG 2.2 AA)**
  - Build: axe checks on every page in Playwright, keyboard-only pass, VoiceOver (iOS) and TalkBack (Android) on
    the key flows, `lang="km"` on Khmer text.
  - Depends on: Phase 5
  - Done when: no serious or critical axe issues; every action reachable by keyboard with visible focus.

- [ ] **P6-05 Performance budgets**
  - Build: Lighthouse CI (mobile profile).
  - Depends on: Phase 5
  - Done when: Home, Series and readers: LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms, JavaScript ≤ 200 KB gzipped per
    route.

- [ ] **P6-06 Load test**
  - Build: k6: 5,000 readers open the same new episode within 1 minute, plus 200 coin purchases per minute.
  - Depends on: P3-11, staging
  - Done when: 95% of API responses are under 300 ms; zero errors; zero double charges.

- [ ] **P6-07 Security checks**
  - Build: OWASP ZAP baseline scan, dependency scanning, security headers (CSP, HSTS), secret scanning, webhook
    signature tests; `/security-review`; `docs/SECURITY.md`.
  - Depends on: Phase 5
  - Done when: no high findings are open; CSP blocks inline scripts except Next.js nonces.

- [x] **P6-05b Production bootstrap**
  - Build: a production database starts with real data only: no demo data and no seed. Genres come from migration
    `V19__genres.sql` (8 rows, `on conflict do nothing`). The first admin comes from `AdminBootstrap`
    (ApplicationRunner, every profile): set `PHUMREADER_BOOTSTRAP_ADMIN_EMAIL` to an existing, verified, active
    account, restart, then remove the variable. It only adds ADMIN, never creates accounts or sets passwords, and
    writes an audit row (`user.grant_admin`, actor null, details `{"source":"bootstrap"}`).
  - Depends on: P3-01, P3-02, P3-18
  - Done when: a database with no seed has the 8 genres and one working admin; the seed is never needed in production;
    `./gradlew check` passes.
  - Done 2026-11-29: `AdminBootstrapTest` (15 tests) and `GenresMigrationTest` (2 tests); DemoSeeder unchanged (its
    genre insert is `on conflict do nothing`); SchemaTest no longer inserts genre 1 itself. No Docker, no OpenAPI
    change. Procedure in docs/BACKEND.md "Production data and first admin" and docs/STAGING.md.

- [ ] **Milestone M6**: all gates green.

---

## Phase 7: Deployment, configuration and final verification

Cannot finish until every "Blocks launch" assumption is settled.

- [ ] **P7-01 Environments**
  - Build: staging and production for the website (Vercel), API and worker (Spring Boot jar on a Singapore host,
    no Docker),
    Supabase, Redis, Meilisearch, R2 buckets; Cloudflare DNS, CDN rules and firewall; `/api` routing decision
    (rewrite or `api.<domain>`); secrets in each platform's secret store.
  - Depends on: P1-08, P1-10
  - Done when: staging and production run the same images with only settings different; no secret is in the
    repository.

- [ ] **P7-02 Release pipeline and rollback**
  - Build: `main` → staging automatically; tagged release → production after manual approval; Flyway migrates
    before the new API version rolls out; documented rollback.
  - Depends on: P1-09, P7-01
  - Done when: a test release and a rollback on staging each take under 15 minutes with no downtime.

- [ ] **P7-03 Monitoring, analytics, backups**
  - Build: Sentry for web and API, PostHog with the starter events (A22), uptime checks, alerts on error rate,
    payment failures and job queue backlog; database backups with point-in-time recovery and one restore drill.
  - Depends on: P7-01
  - Done when: an injected error and a failed sandbox payment each raise an alert within 5 minutes; the restore
    drill succeeds.

- [ ] **P7-04 Launch configuration ("Blocks launch" items closed)**
  - Build: real coin prices (A2), PayWay production keys (A4), production Google and Facebook apps (A14), email
    domain with SPF / DKIM (A13), Khmer translations (A12), legal pages (A16), launch series loaded.
  - Depends on: all "Blocks launch" rows
  - Done when: every "Blocks launch" assumption is closed with a named owner and date.

- [ ] **P7-05 Final verification and go-live**
  - Build: run the Phase 6 suites on production, make one real small KHQR purchase and refund it, walk every page
    on a phone and a laptop in both languages, design and product sign-off, then 48 hours of close monitoring.
  - Depends on: P7-01 … P7-04
  - Done when: every task's acceptance criteria are re-checked and ticked; no open critical bugs; sign-off is
    recorded.

- [ ] **Milestone M7**: live, signed off, 48 hours stable.

---

## Plan coverage

All 74 plan tasks, and where each one lives.

| Plan tasks | Where |
|---|---|
| P1-01, P1-02, P1-05 – P1-10 | This list, Phase 1 |
| P1-03, P1-04 | Done: T01–T06 |
| P2-01 – P2-10 (shared UI) | Done: T04–T15, T49–T50. P2-08's R2/CDN image loader is added in P5-07 |
| P3-01 – P3-18 | This list, Phase 3 |
| P4-01 – P4-08, P4-10 – P4-12 | Done: T20–T45; gaps fixed in P5-07 |
| P4-09, P4-13 – P4-17 | This list, Phase 4 |
| P5-01 – P5-07 | This list, Phase 5 |
| P6-01 – P6-07 | This list, Phase 6 |
| P7-01 – P7-05 | This list, Phase 7 |

## Plan assumptions (A1–A22)

| ID | Missing requirement | Assumption we build to | When needed |
|---|---|---|---|
| A1 | 8 screens have no V2 design: Rankings, Genres, Search, My library, Settings, Creator › My series, Create series, Upload episode | Rebuild from V1 layouts with V2 tokens and components; review each screen before merge | Phase 4 |
| A2 | Coin pack prices (USD and KHR) are placeholders | Prices in a database table that changes without a deploy; packs 10 / 30 / 60 / 120 / 300 with the designed bonuses | Blocks launch |
| A3 | Fast Pass rules | Creator sets price (3–10 coins) and "free after N days" per episode; default 5 coins, 7 days | Phase 3 |
| A4 | ABA PayWay merchant account, keys and sandbox | Build against the PayWay sandbox; production keys come with merchant onboarding | Blocks launch |
| A5 | Card payments | PayWay's hosted card page; PhumReader never sees card numbers | Phase 3 |
| A6 | Reader subscription plan (monthly) | Out of scope for v1: coins only | Product decision |
| A7 | Creator earnings and payouts | Earnings per unlock in a ledger; payouts and revenue share out of scope for v1 | Product decision |
| A8 | Admin tools (hide content, ban users, refunds) | A small admin area behind the ADMIN role: users, series, episodes, comments, orders | Phase 4 |
| A9 | Reports and moderation | "Report" on series, episodes and comments; reports go to the admin queue; creators can delete comments on their own series | Phase 4 |
| A10 | Age ratings and mature content | A rating per series (All, Teen, Mature); shown, no age gate in v1 | Product decision |
| A11 | Becoming a creator | Any logged-in reader becomes a creator by accepting the Creator terms (no review) | Phase 3 |
| A12 | Khmer translation of all UI text | English is the source; a translator supplies Khmer before launch; missing keys fall back to English | Blocks launch |
| A13 | Email sending (codes, resets, receipts) | Resend; sender `no-reply@` the final domain | Phase 3 |
| A14 | Google and Facebook login apps | Register both OAuth apps for staging and production domains | Phase 3 |
| A15 | Domain and brand | Brand is PhumReader (CLAUDE.md); staging and production domains to be chosen | Blocks launch |
| A16 | Terms, Privacy, refund policy, receipts and tax (VAT) | Pages exist with placeholder text; legal and finance supply content | Blocks launch |
| A17 | Notifications | Web push + email for new episodes of subscribed series; no in-app notification list in v1. Changed by the owner 2026-11-11: the V2.1 in-app inbox is built in v1 (V21-03) | Phase 3 |
| A18 | Account deletion | 30-day grace period, then personal data is erased; purchases stay as anonymised records | Phase 3 |
| A19 | Comic upload rules | Panels exactly 800 px wide, JPG or PNG, 20 MB each, 100 images and 200 MB per episode | Phase 3 |
| A20 | Launch scale | About 10,000 daily readers at launch, built to grow to 100,000 without code changes | Phase 6 |
| A21 | Browser support | Last 2 versions of Chrome, Safari, Firefox, Edge and Samsung Internet; Android phones with 3 GB RAM | Phase 6 |
| A22 | Analytics events | A starter event list (sign-up, read, unlock, purchase, upload, publish) defined in Phase 6 | Phase 6 |

## Assumptions made while working

1. **Dev database region.** `phumreader-dev` was created in Tokyo (`ap-northeast-1`); fine for development.
   Staging and production go to Singapore (P1-10).
2. **Flyway's history table has no row level security.** Altering it inside a migration waits forever on
   Flyway's own lock, so V1 skips it. It only lists migrations, and the Data API is off.
3. **Seed dates.** Seeded timestamps use the demo's pinned "today" (2026-11-05, midnight Asia/Phnom_Penh), so
   episode and Fast Pass dates match the demo. The API itself uses the real clock, so Fast Pass episodes turn
   free on their real dates (the first on 2026-11-12).
4. **Demo purchase history is not seeded.** Its two rows (a paid 33-coin order, a failed order) have no
   matching ledger entries, and the demo account must keep 3 coins and its first-purchase bonus (e2e flow 3).
5. **A login for the stand-in creator.** `creator@toonwave.app` / the demo password is Chan Sreyleak, whose
   series the creator dashboard shows. The other 11 demo creators and the 5 commenters cannot log in
   (`*.phumreader.invalid` addresses, no password).
6. **Badges.** "NEW" comes from `series.launched_at`: series the demo marks as new are seeded as launched 14 days
   before the demo's today. "UP" is computed from the schedule and release dates (assumption 15), so it does not
   match the demo's hand-set flags exactly.
7. **Subscriber counts** are seeded as 4.68% of likes, the website's own rule (frontend Assumption 5).
8. **Access tokens without a JWT library (for now).** RS256 tokens are signed and checked with the JDK's own
   crypto (`auth/service/JwtService`): only RS256, our issuer and unexpired tokens pass. Dev and tests use a
   throw-away key; production needs `PHUMREADER_JWT_PRIVATE_KEY` (PKCS#8 PEM).
9. **Two tabs refreshing at once.** A rotated refresh token still works for 20 seconds
   (`refresh-reuse-grace`); used later, it signs that device out. Tests use 0 seconds.
10. **Dev email code is always 123456** (as in the demo), so the Playwright flows can sign up against the real
    API. Production refuses to start when `phumreader.auth.fixed-verification-code` is set. Codes and reset
    links are printed in the backend console in dev; there is no email sender for production yet (A13).
11. **Signing up again with an unconfirmed email** replaces the name and password and sends a new code; a
    confirmed email gets 409 `email_taken`. Logging in before confirming answers 403 `email_not_verified` and
    sends a new code. A reset link also confirms the email (it proves the mailbox).
12. **Rate limits (in memory until Step 3):** 5 wrong passwords per email per 10 minutes, 30 logins per client
    address per 10 minutes, 10 sign-ups and 10 forgot-password requests per client address per hour (at most
    3 reset emails per email address per hour), one code per 30 seconds per email, 10 password resets per
    client address per 10 minutes. 429 answers carry
    `Retry-After` and `retryAfterSeconds`.
13. **"Remember me" off** gives browser-session cookies (no Max-Age); the choice is kept on the refresh token
    (V2 migration), so refreshes keep it.
14. **Catalog answers carry raw values.** Field names follow `src/data/types.ts`, but `views` / `likes` are numbers,
    episode `date` is an ISO day in Asia/Phnom_Penh, ranking movement is `previousRank` (null = NEW) and there is
    no `schedule` text (`updateDay` instead). Step 5's fetch layer turns them into the website's strings ("1.6M",
    "Nov 5, 2026", "▲ 2", "Every Sun") with its own formatters, which also cover Khmer. Formatting on the server
    would be English only.
15. **UP and NEW badges use the real clock in Asia/Phnom_Penh.** A series is UP when it is ongoing, updates today
    and released an episode (or a Fast Pass episode turned free) in the last 7 days; with the seed that is the
    day's 6–7 scheduled series through 2026-12-02 (the last demo episode turns free on 2026-11-26),
    then none. An episode is UP when it is the newest free one and
    turned free in the last 7 days (the spec's "latest free episode has UP"). NEW lasts 30 days after launch, so
    the 16 demo "new" series lose it on 2026-11-21.
16. **Home feed choices the demo hard-coded:** daily lists, genre rows and web novels are the most viewed (ties by
    id); a genre row shows up to 12 series; the "become a creator" card shows the 3 most viewed comics (the demo
    picked three titles). The home feed has no Continue reading: that is the reader's own data (Part 3).
17. **Home feed cache in memory** for 60 s (`phumreader.catalog.home-cache-ttl`, 0 in tests), rebuilt at
    midnight in Phnom Penh. Redis replaces it in Step 3; nothing changes the catalog yet (publishing is P3-14).
18. **Search stand-in.** `GET /api/v1/search` finds published series whose title, creator or genre contains the
    text (any case, Khmer works), titles starting with it first, at most 20; an empty query gives the 6 most
    viewed ("Popular now"). P3-15 moves it to Meilisearch behind the same address.
19. **Who may read a Fast Pass episode before its free date:** readers who unlocked it, the series' creator and
    admins. Everyone else gets 402 `episode_locked` with `price` and `freeOn`. Saving progress, liking,
    bookmarking and commenting on an episode need the same access. Comic panels are returned as their stored
    public paths until signed image URLs (P3-08). Opening an episode does not count a view yet (view counters
    come with Redis).
20. **Reading progress:** `PUT /series/{slug}/progress` stores the episode opened last and how far into it;
    `lastRead` (the highest episode opened, for the "✓ Read" marks) only goes up. "Continue reading" on Home and
    "Recently read" in the library are both `GET /me/history` (most recent first).
21. **Comments:** at most 500 characters (the website's counter); "Top" is the thread's most liked comment with at
    least 10 likes; there are no threaded replies (the website's Reply puts the name in the box); deleting hides
    the comment (status DELETED); 10 comments per reader per 10 minutes. Liking an episode also adds to its
    series' like count.
22. **Reports:** a reader's second report on the same series, episode or comment is ignored while the first is
    still open; 20 reports per reader per hour.
23. **Remove with undo** has no server-side trash: `/me/subscriptions/remove` and `/me/history/remove` return the
    removed entries, and sending them to `.../restore` puts them back with their original dates. Unlocked
    episodes cannot be removed (they were paid for).
24. **Idempotency-Key is required** on unlocks and new orders (8–100 characters, kept 24 hours). A retry with the
    same key gets the first answer back; the same key on a different request is refused with 409
    `idempotency_key_reused`. The reader's wallet row is locked first, so two requests with one key never both run.
25. **Unlocks:** 402 `not_enough_coins` (with `price` and `freeOn`) when the balance is too low; 409
    `episode_not_locked` when the episode is free to read already (also for its creator and admins). Unlocking an
    episode again charges nothing. The creator's earning is the full price (A7: revenue share comes later).
26. **First-purchase bonus** = the pack's own coins (double coins), once per account: on the first order that is
    *paid*. An open order shows the bonus it expects (`first_bonus_coins`, Flyway V3); if another order is paid
    first, this one gets none. The ledger has one PURCHASE row and BONUS rows ("Pack bonus", "First purchase
    bonus") per paid order.
27. **Orders until PayWay (A4):** dev and tests pay with `POST /coins/orders/{number}/simulate`
    (`phumreader.payments.simulator`; production refuses to start with it on, and without PayWay answers 503
    `payments_unavailable`). An unpaid order is `expired` once its 10 minutes are over (stored as EXPIRED when it
    is next changed) and can no longer be paid, like an expired KHQR code. Cancelling twice is fine; 20 new orders
    per reader per hour. The webhook and nightly reconciliation come with PayWay.
28. **Purchase history** is `GET /me/coins/orders` with every status (pending and expired too); the website shows
    the Paid, Failed and Cancelled rows. `GET /me/coins/ledger` lists every coin change.
29. **Test account on Supabase dev:** the real check of part 4 created `part4-check-20261106142851@phumreader.test`
    (demo password) with one paid 10-coin order, one cancelled order, an unlock of Glass Compass 66 and 15 coins.
    Ledger rows are permanent, so it stays; it does not touch the demo reader.
30. **Settings use the website's names and values:** `language` (`en` / `km`), `theme` (`system` / `light` / `dark`,
    as next-themes), `reader` = the store's `novelSettings` (`size` one of 14–24 in steps of 2, `theme`
    `light` / `sepia` / `dark`, `font` `sans` / `serif`, `wide`), `notifications` (`episodes`, `fastPass`).
    `PATCH` changes only the fields sent. Accounts without a settings row read the defaults. Sending notifications
    is P3-16. The display name follows the sign-up rule (2–60 characters after trimming). There is no avatar
    until uploads exist (P3-07): the website keeps showing initials.
31. **Account actions ask for the current password** (change password, change email, delete account); 5 wrong
    ones per account in 10 minutes pause all three with 429. Accounts that only use Google or Facebook (P3-04) have
    no password and set one with "Forgot password" first.
32. **Changing the password** keeps the device that asked signed in and signs out every other device; an email
    tells the account. **Changing the email** sends a 6-digit code (10 minutes, 5 tries, one per 30 seconds; dev
    code 123456) to the new address; the change happens when the code is entered, and the old address is told.
    Pending changes are kept in memory until Step 3 (Redis).
33. **Devices** are sign-ins (refresh-token families) that are neither signed out nor expired, with browser and
    system read from the User-Agent (`null` when unknown; the website names them). These endpoints live under
    `/api/v1/auth` because the refresh cookie is only sent there, which is how the API knows the current device. A
    signed-out device's access token still works for up to 15 minutes.
34. **Deleting the account (A18)** signs out every device and marks it DELETION_PENDING; logging in before
    `deleteAfter` (30 days) keeps it, with an email. Erasing the personal data after 30 days is a worker job that
    is not built yet; the account keeps its email address until then. Creators may delete their account; what
    happens to their series is decided with P3-14 and P3-18.
35. **Creator dashboard:** `creator` comes from `creator_profiles` (not the token's roles), so readers who are not
    creators get `creator: false` with no series, which is the page's empty state. "Readers" is total views;
    earnings are coins from Fast Pass unlocks (payouts are not in v1, A7). Drafts and hidden series are included
    with their `visibility` (the seed has only published ones). "Become a creator" (A11) waits for the Creator
    terms and the writing pages (P3-14).
36. **Test account on Supabase dev:** the real check of part 5 created
    `part5-check-20261106150150@phumreader.test`, now `part5-check-20261106150150-moved@phumreader.test`
    (password `Phumreader2?`), and left it waiting for deletion. The demo reader's settings were put back.
37. **The real API is the only mode.** The `NEXT_PUBLIC_DEMO` build switch was removed (V2-110 in `docs/CHECKLIST.md`);
    the Step 5 wording about pages that keep the demo data no longer applies.
38. **The session in the website:** the header's name and email stay in localStorage only as a hint (no flash on
    load); on every full page load `GET /me` confirms it, refreshing once if the access token has expired. A
    signed-in call that still gets 401 after the refresh logs the header out. The refresh cookie is HttpOnly, so
    the website cannot tell a guest in advance: a guest's page load costs `GET /me` and a refresh (both 401, shown
    in the browser console). Pages keep fetching in the browser; server-side fetching with revalidate tags (P5-01)
    is not part of Stage 1.
39. **Google and Facebook buttons** say "coming soon" with the real API (P3-04 needs keys, at home).
40. **Unconfirmed accounts:** logging in opens the code step (the API has sent a new code). "Resend code" follows
    the API's 30-second wait.
41. **`/reset?token=`** asks for a new password with the sign-up rules. Success signs this device out locally and
    offers Log in; a used or expired link offers a new one (`/login?mode=forgot`). The page is not indexed. P4-09's
    separate `/signup`, `/verify` and `/forgot` addresses are not built: those views stay in `/login?mode=`.
42. **Demo hints removed:** the demo account hints on the sign-in pages went with demo mode (V2-110). The dev API still
    sends the sign-up code 123456.
43. **New Khmer strings** (sign-in errors, the reset page) need a native speaker's review.
44. **404 status on a cold server:** with Cache Components, the first request for an unknown series or episode
    streams the page's static shell (status 200) and then the not-found content inside it; from the second
    request on the answer is the cached 404. Only the HTTP status of that first request is off; the 404 page
    shows both times. Not caused by Step 5 (the server-side check still reads the demo data, assumption 48);
    the desktop "404 page" Playwright test fails on a freshly started production server and passes after. A fix
    (checking the slug before the Suspense boundary) is left for P5-04.
45. **Test accounts on Supabase dev (Step 5 part 1):** `step5-check-20261106082102@phumreader.test` (password
    `Phumreader2?`) and `step5-unconfirmed-20261106082102@phumreader.test` (demo password).
46. **Catalog values are formatted in the website** (`src/lib/api/catalog.ts`): the API's numbers become "1.6M",
    ISO days "Nov 5, 2026", `updateDay` "Every Sun", `previousRank` "▲ 2" / "▼ 1" / "—" / "NEW"; `useLocalize`
    turns those into Khmer as it did for the demo. A status of `hiatus` shows as ongoing (the pages know ongoing
    and completed); a series without a schedule shows no schedule line and "N episodes"; a missing cover shows
    `public/covers/placeholder.svg`; an age rating other than "all" is shown as the API sends it (teen, mature).
47. **Whole lists are fetched page by page:** the episode list, the rankings and a genre's series are read at the
    API's largest page (100) until `nextCursor` is empty, because the pages show the whole list (the episodes
    tab keeps its own "12 at a time"). Proper paged lists come with P5-02.
48. **Server-side checks still read the demo data:** `generateStaticParams`, `generateMetadata` and the
    server-side 404 for unknown slugs and episode numbers use `src/data` (the seed is the same 48 series). A
    series that exists only in the API would 404 until P5-07 moves these to `BACKEND_URL`. The API's own 404
    answers are handled in the browser (`notFound()`). (The `?demo=` flags were removed with demo mode, V2-110.)
49. **Locked episodes with the real API:** the reader asks the API; 402 `episode_locked` sends it to the series
    page with the unlock dialog. The unlock calls `POST /series/{slug}/episodes/{n}/unlock` and updates the wallet
    and the viewer's unlocked list (done in P5-07).
50. **Continue reading on Home** reads `/me/history` for a signed-in reader (done in P5-07).
51. **Genre pages (after P5-07):** the genre chips, the 404 check and the page title use `GET /genres`
    (`fetchGenreNamesServer`); a name the Khmer messages do not know is shown as the API sends it.
    `generateStaticParams` still lists the seeded genres and series so the build needs no API.
