import { describe, expect, it } from "vitest"
import { useAppStore } from "@/lib/store"

// The persist migrate step runs on the saved state when its version is older than STORE_VERSION.
const migrate = (state: Record<string, unknown>, version: number) =>
  useAppStore.persist.getOptions().migrate!(state, version) as unknown as Record<string, unknown>

describe("store migration", () => {
  it("is at version 4", () => {
    expect(useAppStore.persist.getOptions().version).toBe(4)
  })

  it("drops the demo accounts (plaintext passwords) and payoutSet from a v3 save", () => {
    const out = migrate(
      {
        user: { name: "Sokha", email: "reader@phumireader.app" },
        coins: 12,
        accounts: [{ email: "reader@phumireader.app", password: "PhumiReader1!" }],
        payoutSet: true,
      },
      3
    )
    expect(out).not.toHaveProperty("accounts")
    expect(out).not.toHaveProperty("payoutSet")
    expect(out.coins).toBe(12)
    expect(out.user).toEqual({ name: "Sokha", email: "reader@phumireader.app" })
  })

  it("drops them from a v1 save too, and keeps the v2 and v3 steps", () => {
    const out = migrate({ coins: 9, purchases: [{ date: "x" }], accounts: [], payoutSet: false }, 1)
    expect(out).not.toHaveProperty("accounts")
    expect(out).not.toHaveProperty("payoutSet")
    expect(out.coins).toBe(0)
    expect(out.purchases).toEqual([])
  })

  it("leaves a v4 save alone", () => {
    const out = migrate({ coins: 7, accounts: [{ email: "kept@example.com" }] }, 4)
    expect(out.coins).toBe(7)
    expect(out).toHaveProperty("accounts")
  })
})
