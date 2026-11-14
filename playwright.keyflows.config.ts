import { defineConfig, devices } from "@playwright/test"

/**
 * P6-03: the six key flows (design/spec.md "Key flows to test end to end") against the real API, on desktop Chrome,
 * an emulated Android phone (Pixel 7) and an iPhone (iPhone 15, WebKit). `npm run test:e2e:flows`.
 *
 * - Locally (E2E_BASE_URL unset): the app is built in real mode and started on :3100, like playwright.real.config.ts;
 *   the backend must run on :8080 with the payment simulator
 *   (`cd backend && PAYMENTS_SIMULATOR=true PAYWAY_HOSTED_CHECKOUT=false ./gradlew bootRun`).
 * - Staging: E2E_BASE_URL=https://… (no web server is started here); see e2e/real-helpers.ts for E2E_PAYMENT and
 *   the admin account, and .github/workflows/e2e-nightly.yml.
 * - Every run signs up new accounts (e2e-…@phumireader.test) and does not delete them: clean staging up now and then.
 * - Flow 4 uploads a cover and episode images, so it needs object storage: RustFS locally
 *   (`npm run services:docker:up`), R2 on staging.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100"

export default defineConfig({
  testDir: "./e2e",
  testMatch: "key-flows.real.spec.ts",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    headless: process.env.CI ? true : false,
    baseURL,
    trace: "retain-on-failure",
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run build && npx next start -p 3100",
        url: "http://localhost:3100",
        reuseExistingServer: true,
        // Real mode: a process variable wins over the demo setting in .env.local.
        env: { NEXT_PUBLIC_DEMO: "0" },
        timeout: 300_000,
      },
  projects: [
    { name: "desktop-chrome", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "android", use: { ...devices["Pixel 7"] } },
    { name: "iphone", use: { ...devices["iPhone 15"] } },
  ],
})
