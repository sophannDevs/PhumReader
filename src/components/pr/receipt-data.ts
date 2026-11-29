"use client"

import { coinPacks, type PaymentMethodId } from "@/data"
import { ApiError } from "@/lib/api/client"
import { useAccountEmail } from "@/lib/me"
import { useCoinsPage } from "@/lib/queries"
import { useCoins, useHydrated } from "@/lib/store"
import { type OrderView, useOrder } from "@/lib/wallet"

/**
 * One order as the Receipt page shows it (spec §25, prototype Receipt), from `GET /coins/orders/{number}`.
 */
export type ReceiptStatus = "Paid" | "Failed" | "Cancelled" | "Refunded" | "Pending"

export type Receipt = {
  id: string
  /** Order time, epoch ms (shown in ICT) */
  at: number
  /** The pack's coins */
  base: number
  bonus: number
  first: number
  /** base + bonus + first */
  total: number
  method: PaymentMethodId
  status: ReceiptStatus
  /** Failed because the KHQR code ran out of time */
  expired: boolean
  priceUSD: string
  priceKHR: string
  /** Coins of this order already spent (paid orders) */
  spent: number
  /** Real API (V21-06): the reader's refund request, with the admin's note when declined */
  refundRequest?: { status: "open" | "approved" | "declined"; note: string | null; at: number; coins: number | null }
  /** Epoch ms of the refund request (the Receipt's timeline) */
  refundRequestedAt?: number
}

type PaidRow = { orderId?: string; at?: number; date: string; coins: number; status: string }

/**
 * Coins of an order still unused: spending takes the oldest coins first, so the current balance sits in the newest
 * paid orders. An order missing from `rows` (the history hasn't loaded) counts as the newest one.
 */
function unusedOf(id: string, total: number, rows: PaidRow[], balance: number): number {
  const time = (r: PaidRow) => r.at ?? Date.parse(r.date)
  const paid = rows.filter((r) => r.status === "Paid" && r.orderId).sort((a, b) => time(b) - time(a))
  let left = balance
  for (const r of paid) {
    const unused = Math.min(r.coins, Math.max(0, left))
    if (r.orderId === id) return unused
    left -= unused
  }
  return Math.min(total, Math.max(0, balance))
}

const placeholderPrice = (base: number) => {
  const p = coinPacks().find((x) => x.coins === base)
  return { priceUSD: p?.priceUSD ?? "[PRICE USD]", priceKHR: p?.priceKHR ?? "[PRICE KHR]" }
}

const REAL_STATUS: Record<OrderView["status"], ReceiptStatus> = {
  paid: "Paid",
  failed: "Failed",
  expired: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
  pending: "Pending",
}

function fromApi(o: OrderView, rows: PaidRow[], balance: number): Receipt {
  const status = REAL_STATUS[o.status]
  const fallback = placeholderPrice(o.coins)
  return {
    id: o.orderNumber,
    at: Date.parse(o.createdAt),
    base: o.coins,
    bonus: o.bonusCoins,
    first: o.firstBonusCoins,
    total: o.totalCoins,
    method: o.method,
    status,
    expired: o.status === "expired",
    priceUSD: o.priceUsdCents == null ? fallback.priceUSD : `$${(o.priceUsdCents / 100).toFixed(2)}`,
    priceKHR: o.priceKhr == null ? fallback.priceKHR : `${o.priceKhr.toLocaleString("en-US")} ៛`,
    spent: status === "Paid" ? o.totalCoins - unusedOf(o.orderNumber, o.totalCoins, rows, balance) : 0,
    ...(o.refundRequest
      ? {
          refundRequest: {
            status: o.refundRequest.status as "open" | "approved" | "declined",
            note: o.refundRequest.note ?? null,
            at: Date.parse(o.refundRequest.requestedAt),
            coins: o.refundRequest.refundedCoins ?? null,
          },
          refundRequestedAt: Date.parse(o.refundRequest.requestedAt),
        }
      : {}),
  }
}

export type ReceiptState =
  | { state: "loading" }
  | { state: "error"; retry: () => void }
  | { state: "login" }
  | { state: "notFound" }
  | { state: "ready"; receipt: Receipt }

/**
 * The receipt for order `id`: the order, plus the purchase history for spent / unused coins (the store's balance
 * mirrors the API's).
 */
export function useReceipt(id: string): ReceiptState {
  const hydrated = useHydrated()
  const email = useAccountEmail()
  const balance = useCoins()
  const real = useOrder(id)
  const history = useCoinsPage()

  if (!hydrated) return { state: "loading" }
  if (!email) return { state: "login" }
  if (real.isPending) return { state: "loading" }
  if (real.isError) {
    if (real.error instanceof ApiError && (real.error.status === 404 || real.error.status === 403)) return { state: "notFound" }
    return { state: "error", retry: () => void real.refetch() }
  }
  // The history only refines spent / unused coins (see `unusedOf`).
  const rows: PaidRow[] = history.data?.history ?? []
  return { state: "ready", receipt: fromApi(real.data, rows, balance) }
}
