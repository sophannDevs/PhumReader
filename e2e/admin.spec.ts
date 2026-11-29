import { expect, test, type Page } from "@playwright/test"
import { visible } from "./helpers"
import { adminSession, newAccount, signUpViaApi } from "./real-helpers"

const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)

/** /admin (V2.1 AdminShell) on the real API: admins only; every queue opens; no sideways scroll. */
test.describe("Admin", () => {
  test("logged out and readers see the admins-only message", async ({ page }) => {
    await page.goto("/admin")
    await expect(visible(page.getByRole("heading", { name: "This area is only for PhumiReader admins" }))).toBeVisible()
    await signUpViaApi(page, newAccount("Reader"))
    await page.goto("/admin")
    await expect(visible(page.getByRole("heading", { name: "This area is only for PhumiReader admins" }))).toBeVisible()
  })

  test("the admin sees the overview and each queue", async ({ browser }) => {
    const admin = await adminSession(browser)
    try {
      for (const [path, heading] of [
        ["/admin", "Today"],
        ["/admin/series", "Series review"],
        ["/admin/reports", "Reports"],
        ["/admin/payments", /Payments/],
      ] as const) {
        await admin.page.goto(path)
        await expect(visible(admin.page.getByRole("heading", { level: 1, name: heading }))).toBeVisible()
        await noSidewaysScroll(admin.page)
      }
    } finally {
      await admin.close()
    }
  })
})
