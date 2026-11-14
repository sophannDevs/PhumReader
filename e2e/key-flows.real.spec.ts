import { expect, test, type Page } from "@playwright/test"
import { png, selectOption, visible } from "./helpers"
import {
  BASE_URL,
  LOCAL,
  PAYMENT,
  adminSession,
  apiHeaders,
  closeQuietly,
  headerCoins,
  newAccount,
  pay,
  signUpViaApi,
  signUpWithCode,
  sql,
} from "./real-helpers"

/**
 * P6-03: the six key flows of design/spec.md ("Key flows to test end to end") against the real API, each with its
 * own new account, on desktop Chrome, Android (Pixel 7) and iPhone (WebKit): `npm run test:e2e:flows`
 * (playwright.keyflows.config.ts). The demo-mode versions stay in flows.spec.ts and admin-flows.spec.ts.
 */

/** The admin screens are used on a computer: the admin gets a desktop-sized window in the project's browser. */
const ADMIN_WINDOW = { viewport: { width: 1280, height: 900 } }

/** Opens the Comments tab of a series page once the page is interactive. */
async function openComments(page: Page, slug: string) {
  await page.goto(`/series/${slug}`)
  await page.waitForLoadState("networkidle")
  await visible(page.getByRole("tab", { name: /Comments/ })).click()
}

test("1. Sign up from a series -> setup -> back to the series -> Home shows the chosen genres", async ({ page }) => {
  const account = newAccount("Flow1")
  await page.goto("/series/glass-compass")
  await expect(visible(page.getByRole("heading", { level: 1, name: "Glass Compass" }))).toBeVisible()
  // Desktop has "Sign up" in the header; a phone has only "Log in" there (the Sign up tab is on the login page).
  const header = page.locator("header")
  await visible(header.getByRole("link", { name: "Sign up" }).or(header.getByRole("link", { name: "Log in" }))).click()
  await expect(page).toHaveURL(/\/login/)
  if (!/mode=signup/.test(page.url())) await visible(page.getByRole("tab", { name: "Sign up" })).click()
  await signUpWithCode(page, account)

  // First-time setup: language, one genre, alerts; then back to the series it started from.
  await expect(page).toHaveURL(/\/welcome/, { timeout: 20_000 })
  await visible(page.getByRole("button", { name: "Continue" })).click()
  await visible(page.getByRole("button", { name: /Fantasy/ })).click()
  await visible(page.getByRole("button", { name: "Continue" })).click()
  await visible(page.getByRole("button", { name: "Not now" })).click()
  await visible(page.getByRole("button", { name: /Start reading/ })).click()
  await expect(page).toHaveURL(/\/series\/glass-compass$/, { timeout: 20_000 })
  await expect(visible(page.getByRole("heading", { level: 1, name: "Glass Compass" }))).toBeVisible()

  // The picks are saved with the account (in the background); then Home leads with them.
  await expect
    .poll(async () => ((await (await page.request.get("/api/v1/me/settings")).json()) as { preferences: { genres: string[] | null } }).preferences.genres)
    .toEqual(["Fantasy"])
  await page.goto("/")
  await expect(visible(page.getByRole("heading", { name: "Recommended for you" }))).toBeVisible()
  await expect(visible(page.getByText("Because you like Fantasy"))).toBeVisible()
})

test("2. Locked episode, not enough coins -> Coins (pack pre-selected) -> pay -> back -> the unlock dialog reopens -> unlock", async ({
  page,
}) => {
  await signUpViaApi(page, newAccount("Flow2"))
  await page.goto("/series/glass-compass")
  await page.waitForLoadState("networkidle")
  await expect(headerCoins(page)).toHaveText("0")

  // The seed's only coin-locked episodes are Fast Pass ones with fixed free dates (glass-compass 66/67/68 turn free on
  // Nov 12/19/26, 2026): take the last one still locked (the list is newest first).
  await expect(visible(page.getByRole("button", { name: /Episode \d+/ }))).toBeVisible()
  const locked = page.getByRole("button", { name: /^Fast Pass, Episode \d+/ }).locator("visible=true")
  expect(await locked.count(), "glass-compass has no locked episode left: make the seed's Fast Pass dates relative to today").toBeGreaterThan(0)
  const button = locked.last()
  const n = /Episode (\d+)/.exec((await button.getAttribute("aria-label")) ?? (await button.innerText()))?.[1]
  expect(n).toBeTruthy()
  await button.click()

  const dialog = visible(page.getByRole("dialog"))
  await expect(dialog.getByText(/You need 5 more coins/)).toBeVisible()
  await dialog.getByRole("button", { name: /Get coins/ }).click()
  await expect(page).toHaveURL(/\/coins/)

  // The smallest pack that covers the episode is picked and marked.
  await expect(visible(page.getByText("Almost there"))).toBeVisible()
  await expect(visible(page.locator("#pack-10"))).toBeChecked()
  await expect(visible(page.getByText("Covers it"))).toBeVisible()
  await visible(page.getByRole("button", { name: "Continue to payment" })).click()
  await pay(page)
  // The account started at 0, so the balance is what the order added (10, or 20 with the first-purchase bonus).
  const added = visible(page.getByRole("heading", { name: /^\+\d+ coins$/ }))
  const balance = Number(/\d+/.exec((await added.textContent()) ?? "")?.[0])
  expect(balance).toBeGreaterThanOrEqual(10)
  await expect(headerCoins(page)).toHaveText(String(balance))

  // Back to the episode (the button, or automatically after 5 s); the unlock dialog opens again there.
  const back = visible(page.getByRole("button", { name: new RegExp(`Back to episode ${n}`) }))
  await back.click({ timeout: 4_000 }).catch(() => {})
  await expect(page).toHaveURL(/\/series\/glass-compass$/, { timeout: 15_000 })
  const again = visible(page.getByRole("dialog"))
  await expect(again.getByRole("heading", { name: new RegExp(`Unlock episode ${n}`, "i") })).toBeVisible()
  await again.getByRole("button", { name: /Unlock for 5 coins/ }).click()
  await expect(page).toHaveURL(new RegExp(`/read/glass-compass/${n}$`))
  await expect(headerCoins(page)).toHaveText(String(balance - 5))
})

test("3. Comment -> Report -> Admin removes it -> the reporter sees Removed in Settings", async ({ page, browser }) => {
  // The comment's author and the reporter are two accounts, each in its own browser.
  const authorAccount = newAccount("Flow3Author")
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = test.info().project.use
  const authorCtx = await browser.newContext({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL: BASE_URL })
  let admin: Awaited<ReturnType<typeof adminSession>> | null = null
  const text = `E2E flow 3 comment ${authorAccount.email}`
  try {
    const author = await authorCtx.newPage()
    await signUpViaApi(author, authorAccount)
    await openComments(author, "glass-compass")
    await visible(author.getByPlaceholder("What did you think?")).fill(text)
    await visible(author.getByRole("button", { name: "Post", exact: true })).click()
    await expect(visible(author.locator("li", { hasText: text }))).toBeVisible()

    // The reader reports it; the case number comes from the API.
    await signUpViaApi(page, newAccount("Flow3Reporter"))
    await openComments(page, "glass-compass")
    await visible(page.locator("li", { hasText: text }))
      .getByRole("button", { name: `Report comment by ${authorAccount.name}` })
      .click()
    const dialog = visible(page.getByRole("dialog"))
    await dialog.getByRole("radio", { name: /^Spam or scam/ }).click()
    await dialog.getByRole("button", { name: "Send report" }).click()
    const caseLine = dialog.getByText(/^Case R-\d+$/)
    await expect(caseLine).toBeVisible()
    const caseId = ((await caseLine.textContent()) ?? "").replace("Case ", "")
    await dialog.getByRole("button", { name: "Done" }).click()

    // The admin removes the content from the report queue.
    admin = await adminSession(browser, ADMIN_WINDOW)
    const ap = admin.page
    await ap.goto("/admin/reports")
    const queue = visible(ap.getByRole("list", { name: "Open reports" }))
    await queue.getByRole("button", { name: new RegExp(text) }).click()
    const detail = visible(ap.getByRole("region", { name: "Spam or scam" }))
    await expect(detail.getByText(text)).toBeVisible()
    await detail.getByRole("radio", { name: /^Remove content/ }).click()
    // The decision is sent after the 6-second Undo window; wait for it before leaving the page.
    const settled = ap.waitForResponse((r) => r.url().includes("/settle") && r.ok(), { timeout: 20_000 })
    await detail.getByRole("button", { name: "Confirm" }).click()
    await expect(queue.getByRole("button", { name: new RegExp(text) })).toHaveCount(0)
    await settled

    // Readers no longer see it; the reporter's Settings lists the case as Removed.
    // Wait for the list to load (the Post box and another reader's comment) before checking it is gone.
    await openComments(page, "glass-compass")
    await expect(visible(page.getByPlaceholder("What did you think?"))).toBeVisible()
    await expect(visible(page.getByRole("button", { name: /^Report comment by / }))).toBeVisible()
    await expect(page.getByText(text)).toHaveCount(0)
    await page.goto("/settings")
    await page.waitForLoadState("networkidle")
    await expect(visible(page.locator("li", { hasText: caseId }))).toContainText("Removed")
  } finally {
    await closeQuietly(authorCtx)
    if (admin) await admin.close()
    if (LOCAL) {
      sql(`delete from reports where target_type = 'COMMENT' and target_id in (select id from comments where body = '${text}')`)
      sql(`delete from comments where body = '${text}'`)
    }
  }
})

test("4. Create series -> Admin requests changes -> creator fixes and resubmits -> Admin approves -> upload episode 1", async ({
  page,
  browser,
}) => {
  test.setTimeout(300_000)
  const account = newAccount("Flow4")
  const title = `E2E Lanterns ${account.email.split("@")[0].slice(-12)}`
  const field = (id: string) => visible(page.locator(`#${id}`))
  const next = () => visible(page.getByRole("button", { name: "Continue" }))
  await signUpViaApi(page, account)

  // Become a creator (the terms dialog).
  await page.goto("/creator")
  await visible(page.getByRole("button", { name: "Become a creator" })).click()
  const terms = visible(page.getByRole("dialog"))
  await terms.getByLabel("Pen name").fill(account.name)
  await terms.getByRole("checkbox").click()
  await terms.getByRole("button", { name: "Accept and continue" }).click()
  await expect(visible(page.getByText("You’re a creator now"))).toBeVisible()

  // Create series: Basics, Story (the summary has a Telegram handle: the review flags it), Cover (a real upload),
  // Publishing; Submit for review.
  await page.goto("/creator/new")
  await field("cs-title").fill(title)
  await selectOption(field("cs-genre"), { label: "Fantasy" })
  await next().click()
  await field("cs-sum").fill("A ferry girl on the Kampot river finds a lantern that shows the way home. Updates on t.me/lanterns_kh")
  await next().click()
  await visible(page.locator("input[type=file]")).setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: png(600, 800) })
  await expect(visible(page.getByAltText("Cover preview"))).toHaveAttribute("src", /^https?:\/\//, { timeout: 30_000 })
  await next().click()
  await expect(visible(page.getByRole("heading", { level: 2, name: "Publishing" }))).toBeVisible()
  await visible(page.getByRole("group", { name: /Update days/ }).getByRole("button", { name: "Sat" })).click()
  const original = visible(page.getByRole("checkbox", { name: /original work/ }))
  if (!(await original.isChecked())) await original.click()
  await visible(page.getByRole("button", { name: "Submit for review" })).click()
  await expect(visible(page.getByRole("heading", { name: `${title} is in review` }))).toBeVisible()
  const listed = (await (await page.request.get(`/api/v1/creator/series?q=${encodeURIComponent(title)}`)).json()) as {
    series: { id: string }
  }[]
  const id = listed[0].series.id
  expect(id).toMatch(/^[0-9a-f-]{36}$/)

  let cleaned = false
  try {
    const admin = await adminSession(browser, ADMIN_WINDOW)
    const ap = admin.page
    try {
      // The admin requests changes; the contact flag pre-ticks its reason.
      await ap.goto(`/admin/series?id=${id}`)
      await expect(visible(ap.getByRole("heading", { level: 2, name: title }))).toBeVisible()
      await expect(visible(ap.getByText(/Summary may contain a social handle/))).toBeVisible()
      await visible(ap.getByRole("button", { name: "Request changes" })).click()
      await expect(visible(ap.getByRole("checkbox", { name: "Remove contact details or links from the summary" }))).toBeChecked()
      const changesSent = ap.waitForResponse(
        (r) => r.url().includes(`/admin/series/${id}/request-changes`) && r.status() === 204,
        { timeout: 20_000 },
      )
      await visible(ap.getByRole("button", { name: "Send to creator" })).click()
      await expect(visible(ap.getByText("Sent to the creator"))).toBeVisible()
      await changesSent // after the 6-second Undo window

      // The creator sees the request in Manage series, marks it fixed and resubmits.
      await page.goto(`/creator/series/${id}`)
      await expect(visible(page.getByText("Changes needed before this series can go live"))).toBeVisible()
      await visible(page.getByRole("button", { name: "Mark fixed" })).click()
      await visible(page.getByRole("button", { name: "Resubmit for review" })).click()
      await expect(visible(page.getByText(/^Resubmitted\. /))).toBeVisible()
      await expect
        .poll(async () => ((await (await page.request.get(`/api/v1/creator/series/${id}`)).json()) as { visibility: string }).visibility)
        .toBe("review")

      // The admin approves (every check ticked); the series goes live.
      await ap.goto(`/admin/series?id=${id}`)
      await expect(visible(ap.getByRole("heading", { level: 2, name: title }))).toBeVisible()
      const checklist = visible(ap.getByRole("group", { name: "Checklist" }))
      for (const box of await checklist.getByRole("checkbox").all()) await box.check()
      const approved = ap.waitForResponse((r) => r.url().includes(`/admin/series/${id}/approve`) && r.status() === 204, {
        timeout: 20_000,
      })
      await visible(ap.getByRole("button", { name: "Approve" })).click()
      await expect(visible(ap.getByText("Approved. The creator was notified."))).toBeVisible()
      await approved
    } finally {
      await admin.close()
    }
    const live = (await (await page.request.get(`/api/v1/creator/series/${id}`)).json()) as { visibility: string; slug: string }
    expect(live.visibility).toBe("published")
    await page.goto(`/series/${live.slug}`)
    await expect(visible(page.getByRole("heading", { level: 1, name: title }))).toBeVisible()

    // Upload episode 1 and publish it now; readers can open it.
    await page.goto(`/creator/upload?series=${id}`)
    await expect(visible(page.getByText(`${title} · Episode 1`))).toBeVisible()
    await visible(page.getByRole("textbox", { name: /^Episode title/ })).fill("The First Light")
    await visible(page.locator("input[type=file][multiple]")).setInputFiles([
      { name: "ep01_01.png", mimeType: "image/png", buffer: png(800, 1200) },
      { name: "ep01_02.png", mimeType: "image/png", buffer: png(800, 1200) },
    ])
    await expect(visible(page.locator("li", { hasText: "Images ready (2/2) (done)" }))).toBeVisible({ timeout: 60_000 })
    await visible(page.getByRole("radio", { name: /^Publish now/ })).click()
    await visible(page.getByRole("button", { name: "Publish episode" })).click()
    await expect(visible(page.getByRole("heading", { name: "Episode 1 is live" }))).toBeVisible({ timeout: 60_000 })
    expect((await page.request.get(`/api/v1/series/${live.slug}/episodes/1`)).status()).toBe(200)

    // Keep the catalog clean: the series goes back to a draft.
    expect((await page.request.post(`/api/v1/creator/series/${id}/unpublish`, { headers: await apiHeaders(page) })).status()).toBe(200)
    cleaned = true
  } finally {
    // A failed run still unpublishes it (a draft or a series in review answers an error here, which is fine).
    if (!cleaned) {
      try {
        await page.request.post(`/api/v1/creator/series/${id}/unpublish`, { headers: await apiHeaders(page) })
      } catch {
        // The page may be closed already: keep the original test error.
      }
    }
  }
})

test("5. Switch to Khmer -> Home, Series, reader, Coins and Settings follow", async ({ page }) => {
  await signUpViaApi(page, newAccount("Flow5"))
  await page.goto("/")
  await page.waitForLoadState("networkidle")
  await visible(page.locator("header").getByRole("button", { name: /Switch to ខ្មែរ/ })).click()
  await expect(page).toHaveURL(/\/km\/?$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "km")
  await expect(visible(page.locator("header").getByRole("button", { name: /ប្ដូរទៅ EN/ }))).toBeVisible()

  // English addresses now lead to the Khmer pages, each in Khmer.
  const pages: { path: string; km: RegExp; text: (p: Page) => ReturnType<Page["getByText"]> }[] = [
    { path: "/series/glass-compass", km: /\/km\/series\/glass-compass$/, text: (p) => p.getByRole("button", { name: "+ តាមដាន" }) },
    { path: "/read/glass-compass/1", km: /\/km\/read\/glass-compass\/1$/, text: (p) => p.getByRole("heading", { level: 1, name: "ភាគ ១" }) },
    { path: "/coins", km: /\/km\/coins$/, text: (p) => p.getByRole("heading", { level: 1, name: "កាក់" }) },
    { path: "/settings", km: /\/km\/settings$/, text: (p) => p.getByRole("heading", { level: 1, name: "ការកំណត់" }) },
  ]
  for (const { path, km, text } of pages) {
    await page.goto(path)
    await expect(page, path).toHaveURL(km)
    await expect(page.locator("html"), path).toHaveAttribute("lang", "km")
    await expect(visible(text(page)), path).toBeVisible()
  }

  // Home again, through the logo: still Khmer.
  await visible(page.locator("header").getByRole("link").first()).click()
  await expect(page).toHaveURL(/\/km\/?$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "km")
})

test("6. Receipt -> Get help -> contact form already filled in", async ({ page }) => {
  await signUpViaApi(page, newAccount("Flow6"))
  await page.goto("/coins")
  await page.waitForLoadState("networkidle")
  await visible(page.locator("#pack-10")).click()
  await visible(page.getByRole("button", { name: "Continue to payment" })).click()
  await pay(page)

  // Purchase history opens the receipt.
  await page.reload()
  await visible(page.getByRole("link", { name: /^Open the receipt for / })).click()
  await expect(page).toHaveURL(/\/coins\/orders\/[^/]+$/)
  const number = decodeURIComponent(page.url().split("/").pop() ?? "")
  await expect(visible(page.getByText(number).first())).toBeVisible()

  await visible(page.getByRole("link", { name: /Get help with this order/ })).click()
  await expect(page).toHaveURL(/\/help#contact$/)
  await expect(visible(page.getByLabel(/Order number/))).toHaveValue(number)
  await expect(visible(page.locator("#ct-topic"))).toHaveAttribute("data-value", "payment")
})

test("PayWay sandbox: the real KHQR code or ABA app link is shown (E2E_PAYMENT=sandbox)", async ({ page }) => {
  test.skip(PAYMENT !== "sandbox", "Only with E2E_PAYMENT=sandbox; flows 2 and 6 pay with the simulator")
  await signUpViaApi(page, newAccount("Sandbox"))
  await page.goto("/coins")
  await page.waitForLoadState("networkidle")
  await visible(page.locator("#pack-10")).click()
  await visible(page.getByRole("button", { name: "Continue to payment" })).click()
  await pay(page) // checks the QR or app link, then skips: a bot cannot pay the sandbox
})
