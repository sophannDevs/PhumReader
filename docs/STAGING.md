# Free test setup ("staging for $0")

Goal: let other people open the real site (website + API + database) before anything is paid for. This is **not**
the production plan (P7-01); it is a throw-away test that also proves P3-01 (migrations and seed on a second
database). Free-tier terms change: check each service's pricing page before you sign up.

```
browser -> Vercel (website, free "Hobby")  -- /api/... rewrite -->  tunnel  -->  API on your computer  -->  Supabase (free)
```

What is checked in this guide: the settings below map to the right properties (secure cookies, a fixed signing
key), the login cookies come back `Secure; HttpOnly; SameSite=Lax`, and `npm run build` with `BACKEND_URL` set
bakes the `/api` rewrite to that address. Not tried here: Vercel itself and a real tunnel.

## 1. Database (Supabase free)

1. supabase.com > New project `phumreader-staging`, region Singapore, a strong password (save it). Free plan is fine
   for a test; the plan wants Pro (point-in-time recovery) for the real staging.
2. Project Settings > API: turn the **Data API off**. Do not use Supabase Auth or Storage.
3. Project Settings > Database > Connection string > **Session pooler** (port 5432, not 6543).
4. Make `backend/.env.staging` (git-ignored by `.env*`):

   ```
   DB_URL=jdbc:postgresql://aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require
   DB_USER=postgres.<project-ref>
   DB_PASSWORD=<password>
   FRONTEND_URL=https://<your-site>.vercel.app
   PHUMREADER_AUTH_SECURE_COOKIES=true
   PHUMREADER_JWT_PRIVATE_KEY=<one line, see below>
   ```

   Make the signing key once and keep it (without it everybody is signed out at every restart):
   `openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 | tr -d '\n'` (paste the output; the base64 body
   alone also works).

## 2. Migrate, seed and check (this is P3-01's "staging" half)

```
cd backend
set -a; source .env.staging; set +a
./gradlew bootRun --args='--spring.profiles.active=dev,seed'
```

Environment variables beat `backend/.env`, so your local dev settings are untouched. Flyway builds all tables (V1 to
V8) on the empty database, then the seed loads the demo (about 20 seconds). Check:

- http://localhost:8080/api/v1/health shows `"database":"UP"`.
- SQL editor: `select count(*) from flyway_schema_history;` is 8, `select count(*) from series;` is 48.

Then stop and start it without `seed` (the seed is safe to repeat but not needed again).

> The seed creates `reader@phumireader.app` / `PhumiReader1!` and the dev profile sends every email code as `123456`.
> Fine for a private test; anyone who finds the address could sign up with any email. Never use this profile or the
> seed for production.

## 3. API on your computer + a tunnel

Keep the API running (step 2, without `seed`), then in another terminal:

```
cloudflared tunnel --url http://localhost:8080
```

(`brew install cloudflared`; no account needed.) It prints `https://<random>.trycloudflare.com`. Check
`https://<random>.trycloudflare.com/api/v1/health`.

The address changes every run, and **the website bakes it in at build time** (`BACKEND_URL` in `next.config.ts`),
so each new address needs a new Vercel deploy. For a stable address use a free ngrok static domain
(`ngrok http --domain=<yours>.ngrok-free.app 8080`) or a named Cloudflare tunnel on your own domain.

## 4. Website on Vercel (free Hobby)

Hobby is for non-commercial use: fine for a test, not for launch.

1. vercel.com > Add New > Project > import the GitHub repository (root directory = the repo root).
2. Environment variables (Production): `BACKEND_URL` = the tunnel address (no trailing slash). The site always uses the
   real API; there is no demo build any more.
3. Deploy. The site is `https://<project>.vercel.app`. Put that exact address in `FRONTEND_URL` in
   `backend/.env.staging` and restart the API (links in emails and the Google / Facebook redirect use it).

Because the browser only ever talks to the Vercel address (Vercel forwards `/api/...` to the tunnel), the login
cookies belong to the Vercel site: no CORS settings and no cookie-domain settings are needed.

## What works and what does not in this setup

| Works | Not there (or needs another account) |
|---|---|
| Browse, read, sign up and log in (code `123456`), library, coins with the payment **simulator**, comments, creator pages without uploads, search (PostgreSQL) | Image uploads (need R2 or MinIO; the demo artwork needs neither), real email (the code is fixed; reset links are printed in the API console), Google / Facebook login (P3-04 apps), real payments (ABA PayWay), push, Redis-backed limits (they stay in memory, one API only) |

The test only works while your computer and the tunnel are running. When you are happy, the next step is a small
always-on host for the API (an Oracle Cloud Always Free VM, or a paid host) and the real P7-01 plan.

## Run the key flows against a URL (P6-03)

The six key flows (`e2e/key-flows.real.spec.ts`) can run against any deployed site that has the real API behind it:

```
E2E_BASE_URL=https://your-site.vercel.app \
E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... \
E2E_PAYMENT=simulator npm run test:e2e:flows
```

- `npm run test:e2e:flows:3x` repeats the run 3 times (the "3 runs in a row" check). Projects: desktop-chrome, android
  (Pixel 7) and iphone (iPhone 15, WebKit; install it once with `npx playwright install webkit`).
- `E2E_PAYMENT=simulator` (default) buys coins with the payment simulator, so the API needs `PAYMENTS_SIMULATOR=true`.
  `sandbox` only checks the real PayWay KHQR / "Open ABA Mobile" link and then skips; nobody pays.
- The admin account is used for flows 3 and 4. `E2E_EMAIL_CODE` is the sign-up code (default `123456`).
- Each run creates about 21 accounts (7 per device) and keeps them. The sign-up limit (10 per IP per hour) must be
  raised for the runner, and flow 4 needs image storage. This free setup has neither, so it is not ready for the
  nightly run (`.github/workflows/e2e-nightly.yml`, which only runs when the repository variable `STAGING_URL` is set).
- Do not build or start another real-mode run at the same time (shared `.next` and `test-results`).

## Production and the first admin (P6-05b)

- Production never uses the seed or the dev profile. Its genres come from migration V19, so a new production database
  is ready for creators without any seed. The staging test above is the only place the seed runs.
- To make the first admin on production: sign up on the site with the admin's email and confirm it. Then set
  `PHUMREADER_BOOTSTRAP_ADMIN_EMAIL` to that email in the API's secret store, restart the API, sign in again, and remove
  the variable (leave it empty) with another restart. Details and known facts: docs/BACKEND.md "Production data and
  first admin".
- The same variable also works on this staging setup, for an account that already exists and is verified.

## Troubleshooting

- `502` or "Failed to proxy" on `/api/...`: the tunnel is not running, or Vercel was built with an old address.
- Logged in, then logged out a minute later: `PHUMREADER_JWT_PRIVATE_KEY` is missing (a new key every start), or
  `PHUMREADER_AUTH_SECURE_COOKIES` is not `true` while the site is on https.
- "Connection refused" at start-up: you used the transaction pooler (port 6543); use the session pooler (5432).
