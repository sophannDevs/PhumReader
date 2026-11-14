import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test"
import { selectOption, visible } from "./helpers"

/**
 * Shared helpers for the suites that run against the real API (`real.spec.ts`, `key-flows.real.spec.ts`).
 *
 * Settings (environment):
 * - `E2E_BASE_URL`: the site to test (staging). Unset: the local real-mode build on :3100 with the backend on :8080.
 * - `E2E_PAYMENT`: `simulator` (default; the backend runs with `PAYMENTS_SIMULATOR=true`) or `sandbox` (ABA PayWay
 *   sandbox: the real QR / app link is checked, but a bot cannot pay it, so the paying flows are skipped).
 * - `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD`: an existing admin account (staging). Unset: a new account is made an
 *   admin with psql on the local database (settings from backend/.env).
 * - `E2E_EMAIL_CODE`: the sign-up code (the dev profile sends 123456 to everyone).
 */
export const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3100"
/** True against the local backend: psql and the local Redis may be used for set-up. */
export const LOCAL = !process.env.E2E_BASE_URL
export const PAYMENT: "simulator" | "sandbox" = process.env.E2E_PAYMENT === "sandbox" ? "sandbox" : "simulator"
export const CODE = process.env.E2E_EMAIL_CODE || "123456"
export const PASSWORD = "Phum-Reader-2026!"

export type Account = { name: string; email: string; password: string }

let counter = 0
/** A new, unused account (email unique per run, worker and call). */
export function newAccount(label: string): Account {
  const id = `${Date.now()}-${process.pid}-${counter++}`
  return { name: `E2E ${label} ${id.slice(-6)}`, email: `e2e-${label.toLowerCase()}-${id}@phumireader.test`, password: PASSWORD }
}

/** The coin balance shown in the header chip. */
export const headerCoins = (page: Page) => page.locator("header").getByText(/^\d+$/).first()

/** Logs in on the login page and waits for the header's Account menu. */
export async function logIn(page: Page, email: string, password: string) {
  await page.goto("/login")
  await visible(page.getByLabel("Email")).fill(email)
  await visible(page.getByLabel("Password", { exact: true })).fill(password)
  await visible(page.getByRole("button", { name: "Log in", exact: true })).click()
  await expect(visible(page.getByRole("button", { name: /Account menu/ }))).toBeVisible({ timeout: 20_000 })
}

/**
 * Local only: forgets the sign-up rate limit (10 per IP per hour) in the local Redis, so a full run with many new
 * accounts is not refused. Staging keeps its limit (see the nightly workflow).
 */
export function resetSignupLimit() {
  if (!LOCAL) return
  try {
    execFileSync("sh", [
      "-c",
      "docker exec phumreader-redis-1 sh -c \"redis-cli --scan --pattern 'phumreader:rl:signup:*' | xargs -r redis-cli del\"",
    ])
  } catch {
    // No Docker Redis (the limit is then kept in the API's memory): nothing to clear.
  }
}

/** Fills the Sign up form (the login page must show it) and confirms the email code. */
export async function signUpWithCode(page: Page, account: Account) {
  resetSignupLimit()
  await visible(page.getByLabel("Display name")).fill(account.name)
  await visible(page.getByLabel("Email")).fill(account.email)
  await visible(page.getByLabel("Password", { exact: true })).fill(account.password)
  await visible(page.getByLabel("Confirm password")).fill(account.password)
  await selectOption(visible(page.getByRole("combobox", { name: "Birth year" })), "1995")
  await visible(page.getByRole("checkbox", { name: /Terms/ })).click()
  await visible(page.getByRole("button", { name: "Create account" })).click()
  await expect(visible(page.getByRole("heading", { name: "Verify your email" }))).toBeVisible()
  await visible(page.locator("input[autocomplete=one-time-code], input[inputmode=numeric]")).fill(CODE)
  await visible(page.getByRole("button", { name: "Verify and create account" })).click()
}

/** The CSRF header for direct API calls from the test (cookie-to-header, like the website). */
export async function apiHeaders(page: Page) {
  await page.request.get("/api/v1/auth/csrf")
  const xsrf = (await page.context().cookies()).find((c) => c.name === "XSRF-TOKEN")?.value ?? ""
  return { "X-XSRF-TOKEN": xsrf }
}

/**
 * A new account made through the API (sign up + email code), signed in in this page's browser context. For flows
 * where the sign-up itself is not what is tested.
 */
export async function signUpViaApi(page: Page, account: Account) {
  resetSignupLimit()
  const headers = await apiHeaders(page)
  const created = await page.request.post("/api/v1/auth/signup", {
    headers,
    data: { name: account.name, email: account.email, password: account.password, language: "en", birthYear: 1995 },
  })
  expect(created.status(), await created.text()).toBe(201)
  const verified = await page.request.post("/api/v1/auth/verify", {
    headers: await apiHeaders(page),
    data: { email: account.email, code: CODE },
  })
  expect(verified.status(), await verified.text()).toBe(200)
}

/** Runs SQL on the dev database with psql (settings from backend/.env); only for set-up the API cannot do, like granting ADMIN. */
export function sql(statement: string): string {
  const env = Object.fromEntries(
    readFileSync("backend/.env", "utf8")
      .split("\n")
      .filter((l) => /^[A-Z_]+=/.test(l))
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  )
  const url = new URL(String(env.DB_URL).replace("jdbc:", ""))
  return execFileSync(
    "psql",
    ["-h", url.hostname, "-p", url.port || "5432", "-U", env.DB_USER, "-d", url.pathname.slice(1), "-tA", "-c", statement],
    { env: { ...process.env, PGPASSWORD: env.DB_PASSWORD, PGSSLMODE: "require" } },
  )
    .toString()
    .trim()
}

/** Local only: gives an existing account the ADMIN role (a new sign-in carries it). */
export function grantAdmin(email: string) {
  sql(`insert into user_roles (user_id, role) select id, 'ADMIN' from users where email = '${email}' on conflict do nothing`)
}

/** One `Set-Cookie` header as a Playwright cookie for `BASE_URL`. */
function toCookie(header: string): Parameters<BrowserContext["addCookies"]>[0][number] {
  const [pair, ...attrs] = header.split(";").map((s) => s.trim())
  const eq = pair.indexOf("=")
  const attr = (name: string) =>
    attrs.find((a) => a.toLowerCase().startsWith(`${name.toLowerCase()}=`))?.slice(name.length + 1) ??
    (attrs.some((a) => a.toLowerCase() === name.toLowerCase()) ? "" : undefined)
  const maxAge = attr("Max-Age")
  const sameSite = (attr("SameSite") ?? "Lax").toLowerCase()
  return {
    name: pair.slice(0, eq),
    value: pair.slice(eq + 1),
    domain: new URL(BASE_URL).hostname,
    path: attr("Path") || "/",
    httpOnly: attr("HttpOnly") !== undefined,
    secure: attr("Secure") !== undefined,
    sameSite: sameSite === "strict" ? "Strict" : sameSite === "none" ? "None" : "Lax",
    expires: maxAge ? Math.floor(Date.now() / 1000) + Number(maxAge) : -1,
  }
}

/**
 * Signs in through the API with Node's fetch, outside Playwright, and hands the session cookies to the browser
 * context. The password never passes through a traced fill() or a traced request (traces are uploaded by CI).
 */
async function apiLogIn(ctx: BrowserContext, email: string, password: string) {
  const csrf = await fetch(`${BASE_URL}/api/v1/auth/csrf`)
  const xsrf = csrf.headers.getSetCookie().map(toCookie).find((c) => c.name === "XSRF-TOKEN")?.value ?? ""
  const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": xsrf, Cookie: `XSRF-TOKEN=${xsrf}` },
    body: JSON.stringify({ email, password, remember: false }), // a session cookie: short-lived if it leaks
  })
  // Only the status: the body names the account, never the password.
  if (res.status !== 200) throw new Error(`Admin sign-in failed: HTTP ${res.status}`)
  await ctx.addCookies(res.headers.getSetCookie().map(toCookie))
}

/**
 * A signed-in admin in a browser context of its own, with the same device settings as the test's project. Uses
 * E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD when set (staging); otherwise a new local account is made an admin.
 */
export async function adminSession(browser: Browser, contextOptions: Parameters<Browser["newContext"]>[0] = {}) {
  const ctx = await browser.newContext({ ...contextOptions, baseURL: BASE_URL })
  const page = await ctx.newPage()
  // Any failure from here on signs out whatever session exists and closes the context before rethrowing, so a
  // failed test never leaves a live admin refresh cookie in its uploaded trace.
  try {
    let email = process.env.E2E_ADMIN_EMAIL
    let password = process.env.E2E_ADMIN_PASSWORD
    if (!email || !password) {
      if (!LOCAL) throw new Error("Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run the admin flows against staging.")
      const admin = newAccount("Admin")
      await signUpViaApi(page, admin)
      grantAdmin(admin.email)
      email = admin.email
      password = admin.password
      // The sign-up cookies were issued before the role: sign in again to carry it.
      await ctx.clearCookies()
    }
    await apiLogIn(ctx, email, password)
    // The cookies landed in the browser: the API sees the admin, and the page shows the signed-in header.
    const me = (await (await page.request.get("/api/v1/me")).json()) as { roles: string[] }
    expect(me.roles).toContain("ADMIN")
    await page.goto("/")
    await expect(visible(page.getByRole("button", { name: /Account menu/ }))).toBeVisible({ timeout: 20_000 })
  } catch (error) {
    await adminClose(ctx)
    throw error
  }
  return { ctx, page, close: () => adminClose(ctx) }
}

/**
 * Signs the admin out with Node's fetch (outside Playwright), so the session whose cookie appears in traced requests
 * is already dead when CI uploads the traces, then closes the context. Never throws.
 */
async function adminClose(ctx: BrowserContext) {
  try {
    const cookies = await ctx.cookies()
    const xsrf = cookies.find((c) => c.name === "XSRF-TOKEN")?.value ?? ""
    const res = await fetch(`${BASE_URL}/api/v1/auth/logout`, {
      method: "POST",
      headers: { "X-XSRF-TOKEN": xsrf, Cookie: cookies.map((c) => `${c.name}=${c.value}`).join("; ") },
    })
    // The API answers 204 No Content; any 2xx counts as signed out.
    if (!res.ok) console.warn(`Admin sign-out answered HTTP ${res.status}`)
  } catch (error) {
    console.warn(`Admin sign-out failed: ${String(error)}`)
  }
  await closeQuietly(ctx)
}

/**
 * Pays the open order on the Coins page. `simulator`: the dev simulator's "I've paid" button, then waits for the
 * coins. `sandbox`: checks that the real PayWay KHQR code or ABA app link is shown, then skips the rest of the test
 * (a bot cannot pay the sandbox; docs/BACKEND_CHECKLIST.md P3-11).
 */
export async function pay(page: Page) {
  if (PAYMENT === "sandbox") {
    await expect(
      visible(page.getByRole("img", { name: "KHQR code to scan and pay" }).or(page.getByRole("link", { name: "Open ABA Mobile" }))),
    ).toBeVisible({ timeout: 30_000 })
    test.skip(true, "The PayWay sandbox shows a real QR code but cannot be paid by a bot")
    return
  }
  await visible(page.getByRole("button", { name: "I've paid (simulate)" })).click()
  await expect(visible(page.getByText(/\+\d+ coins/).first())).toBeVisible()
}

/** Closes a browser context and ignores a context that is already closed. */
export async function closeQuietly(ctx: BrowserContext) {
  await ctx.close().catch(() => {})
}
