import { expect, test, type Page } from "@playwright/test"
import { visible } from "./helpers"
import { newAccount, signUpViaApi, type Account } from "./real-helpers"

/** A new account that has accepted the creator terms (the same steps as the key flows: /creator, then the dialog). */
async function creatorAccount(page: Page, label = "Creator"): Promise<Account> {
  const account = newAccount(label)
  await signUpViaApi(page, account)
  await page.goto("/creator")
  await visible(page.getByRole("button", { name: "Become a creator" })).click()
  const terms = visible(page.getByRole("dialog"))
  await terms.getByLabel("Pen name").fill(account.name)
  await terms.getByRole("checkbox").click()
  await terms.getByRole("button", { name: "Accept and continue" }).click()
  await expect(visible(page.getByText("You’re a creator now"))).toBeVisible()
  return account
}

/** Creator tools on the real API (spec §14–16, §21): access and the old V1 addresses. */
test.describe("Creator tools", () => {
  test("logged out asks to log in, in English and Khmer", async ({ page }) => {
    await page.goto("/creator/new")
    await expect(visible(page.getByText("Log in to open Creator studio"))).toBeVisible()
    await page.goto("/km/creator/new")
    await expect(visible(page.getByText("ចូលគណនីដើម្បីបើកស្ទូឌីយោអ្នកនិពន្ធ"))).toBeVisible()
  })

  test("a reader without the creator role is invited to become one", async ({ page }) => {
    await signUpViaApi(page, newAccount("Reader"))
    await page.goto("/creator/upload")
    await expect(visible(page.getByRole("heading", { name: "Become a creator to publish" }))).toBeVisible()
  })

  test("the V1 addresses open the V2.1 pages", async ({ page }) => {
    await creatorAccount(page)
    for (const [from, to] of [
      ["/creator/series", /\/creator$/],
      ["/creator/series/new", /\/creator\/new$/],
      ["/creator/series/C1/edit", /\/creator\/series\/C1\?tab=details$/],
      ["/creator/series/C1/episodes/new", /\/creator\/upload\?series=C1$/],
    ] as const) {
      await page.goto(from)
      await expect(page).toHaveURL(to)
    }
  })
})
