# PhumiReader

PhumiReader (ភូមិReader; ភូមិ means "village") is a webtoon-style site for comics and web novels for readers in
Cambodia, in English and Khmer. The website (Next.js) is in the repo root; the Spring Boot API lives in
[`backend/`](backend/README.md) (plan: [docs/BACKEND.md](docs/BACKEND.md), progress: [docs/BACKEND_CHECKLIST.md](docs/BACKEND_CHECKLIST.md)).
The website always talks to the API. The demo mode is gone. The few V2.1 features the API does not have yet keep
their state in the browser; they are listed under "Assumptions" in [docs/CHECKLIST.md](docs/CHECKLIST.md).

## Run it

Requires Node 22 or newer and npm. The website needs the API for real data, so start the API first (next section).

```bash
git clone https://github.com/sophannDevs/PhumReader.git && cd PhumReader
npm install
npm run dev                                # http://localhost:3000  (Khmer: http://localhost:3000/km)
```

With no API running, the pages show their error state. `.env.example` lists every setting; restart `npm run dev`
after changing `.env.local`.

| Command | What it does |
| --- | --- |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen && tsc --noEmit` |
| `npm run build` | production build |
| `npm test` | Vitest + Testing Library + MSW: unit and component tests in `src/**/*.test.ts(x)`. The API is mocked, so no backend is needed. The empty, error and slow states of the data pages are tested here (for example `src/components/pr/home-series-states.test.tsx`). `npm run test:watch` re-runs on save |
| `npm run test:e2e` | Playwright tests in `e2e/` against the real API. Needs the API on :8080 (next section) started with `PAYMENTS_SIMULATOR=true` and `PAYWAY_HOSTED_CHECKOUT=false`; these are the dev profile's defaults, so do not override them in `backend/.env`. Playwright builds the site and starts it on :3100 itself (run `npx playwright install chromium` once). If something already listens on :3100 it is reused, so stop it first. `key-flows.real.spec.ts` is excluded here; see `test:e2e:flows` in [docs/STAGING.md](docs/STAGING.md). With `CI=true` the browser runs headless |
| `npm run test:e2e:real` | The same command as `npm run test:e2e` (kept as a second name) |
| `npm run api:gen` | TypeScript types `src/lib/api/schema.d.ts` from `backend/openapi/openapi.json` |
| `npm run api:check` | fails when `src/lib/api/schema.d.ts` is out of date |

GitHub Actions runs lint, typecheck, `npm test`, `api:check` and the build for the website, and `./gradlew check` for
the API. It does not run Playwright (no backend runs there). The nightly key flows against a deployed site are in
`.github/workflows/e2e-nightly.yml` and run only when the repository variable `STAGING_URL` is set.

## Run the backend

Requires Java 21 (for example Temurin 21). Docker is optional: it only runs the local helper services (Redis,
Meilisearch, S3 storage, Mailpit); the API and its tests do not need it.

1. `cp backend/.env.example backend/.env` (Windows Command Prompt: `copy backend\.env.example backend\.env`) and fill
   in `DB_URL`, `DB_USER` and `DB_PASSWORD` from your Supabase project's session pooler (see the comments in the
   file). `backend/.env` is git-ignored. If they are missing the API stops at start-up and names them.
2. `cd backend` then `./gradlew bootRun` (Windows Command Prompt: `gradlew.bat bootRun`): the API starts on
   http://localhost:8080.
3. In another terminal, `npm run dev` in the repo root: the website forwards `/api/...` to the API (`BACKEND_URL` in
   `.env.local`, default `http://localhost:8080`). Check: http://localhost:3000/api/v1/health shows
   `{"status":"UP","database":"UP"}`.

To run the API's tests and style checks: `cd backend && ./gradlew check` (no database, no network, no Docker).

Local services (optional, for Redis, search, file storage and email; the API falls back to built-in stand-ins
without them). Pick one way; both use the same ports:

- Docker: `npm run services:docker:up` (stop with `npm run services:docker:down`), see `docker-compose.yml`.
- Homebrew on macOS: `npm run services:start` / `npm run services:stop`.

`npm run services:check` shows whether each service is healthy.

Details and commands: [backend/README.md](backend/README.md). To let other people try the site for $0 (Vercel + a
free Supabase database + the API on your computer behind a tunnel): [docs/STAGING.md](docs/STAGING.md).

## Seeded accounts

The API's dev seed (`cd backend && ./gradlew bootRun --args='--spring.profiles.active=dev,seed'`, see
[docs/BACKEND.md](docs/BACKEND.md)) creates these accounts:

- **reader@phumireader.app** / **PhumiReader1!** (Sokha Chan, 3 coins).
- **creator@toonwave.app** / **PhumiReader1!** (Chan Sreyleak, the seed's creator with series; the name "Toonwave"
  is the old one and stays in the seed data).
- No admin is seeded. For the admin area (`/admin`), give an existing account the ADMIN role in the local database:
  `insert into user_roles (user_id, role) select id, 'ADMIN' from users where email = '<email>' on conflict do nothing;`
  then sign in again. The e2e tests do this with `psql` (`grantAdmin` in `e2e/real-helpers.ts`).
- Sign-up works with any new email. The email code is **123456** on the dev API, which prints emails (such as reset
  links) in its console.
- "Continue with Google / Facebook" sign in through the API (P3-04: the provider app settings go in `backend/.env`;
  Google is checked, Facebook is not set up yet). Apple says "coming soon".
- Some state the API does not store yet (see the V2.1 Assumptions in `docs/CHECKLIST.md`) is kept per browser in
  `localStorage` under `phumireader.` keys. To start over, delete those keys (or the site data) in the browser's
  developer tools.
- Payments are placeholders only (`[PAYMENT PROVIDER FORM]`, `[KHQR PLACEHOLDER]`). With the dev payment simulator,
  use "I've paid (simulate)" or "Simulate failed payment" on the payment step. There are no real card fields and
  prices stay `[PRICE USD]` / `[PRICE KHR]`.

## Try it by hand

Sign in as the seeded accounts above, with the API running:

- **Reader** (reader@phumireader.app): Home → a series → a locked Fast Pass episode → Coins (simulated payment) →
  back to the unlocked episode; Library, Notifications, Settings, Help; report a comment.
- **Creator** (creator@toonwave.app): `/creator` → New series (4 steps) → Manage series → Upload episode; Earnings
  and the public profile.
- **Admin** (an account with the ADMIN role): `/admin` → Series review (approve / request changes), Reports, Payments.
- **Khmer:** the language button in the header (or `/km/...`). **Design reference:** `/dev/foundations` (development
  only).

## Stack

Next.js (App Router, Cache Components) + TypeScript strict, Tailwind CSS v4 + shadcn/ui (Radix) + lucide-react,
next-intl (`en`, `km`; English has no URL prefix, Khmer lives under `/km`), TanStack Query, react-hook-form + zod,
zustand (persisted), sonner. Fonts through `next/font`: Inter, Kantumruy Pro, Noto Serif.

## Folder structure

```
src/app/[locale]/(site)/     home, series/[slug], search, rankings, genres, coins, library, notifications, settings,
                             help, legal/[doc], creators/[handle], creators/join, creator (studio), welcome, ...
src/app/[locale]/(reader)/   read/[slug]/[episode], novel/[slug]/[chapter]
src/app/[locale]/(auth)/     login (?mode=signup), verify, reset
src/app/[locale]/(admin)/    admin, admin/series, admin/reports, admin/payments
src/components/ui/           shadcn/ui components
src/components/pr/           PhumiReader patterns (SeriesCard, EpisodeRow, UnlockDialog, ...) and page bodies
src/components/layout/       header, footer, tab bar, reader bars, auth layout, search palette
src/components/auth/         login / sign up / verify / forgot views
src/data/                    demo-data.json (the seed's content source) and typed selectors
src/lib/                     store.ts, queries.ts, format.ts, localize.ts, routes.ts
src/lib/api/                 the API client; schema.d.ts generated from the backend's OpenAPI file (npm run api:gen)
backend/                     Spring Boot API (Java 21, Gradle), see backend/README.md
src/messages/                en/<namespace>.json, km/<namespace>.json, merged by the generated index.ts
e2e/                         Playwright tests: the 6 key flows (key-flows.real.spec.ts), real.spec.ts, admin and
                             creator tests, page and system-page tests
design/                      V2.1 design pack (screens, prototype-src, foundations, spec, i18n): do not edit
docs/CHECKLIST.md            V2.1 task checklist, progress and assumptions (docs/CHECKLIST-v1.md: finished V1 list)
scripts/                     data:sync (design → src/data), i18n:km (Khmer dictionary → km.json), services
```

Seed content (titles, synopses, comments, chapter text) is English in both languages; the interface text is
translated. Khmer UI strings come from `design/i18n/km-dictionary.json` (`npm run i18n:km`) where it has them;
none of it has been reviewed by a native speaker yet.

After changing `design/demo-data.json`, run `npm run data:sync`. After changing `src/messages/en/*.json`, run
`npm run i18n:km` (or `npm run i18n:km -- <namespace>`); after adding or removing a namespace file, `npm run i18n:index`.
