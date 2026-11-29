"use client"

import { ApiError, api, type Schemas } from "@/lib/api/client"
import { useAppStore, type StoredUser } from "@/lib/store"

/**
 * Sign-in. The session lives in HttpOnly cookies set by the API; the store only keeps the name and
 * email for the header.
 */

type Me = Schemas["MeResponse"]

export const toUser = (me: Me): StoredUser => ({ name: me.displayName, email: me.email, roles: me.roles, avatarUrl: me.avatarUrl ?? null })

export type SignupData = { name: string; email: string; password: string; birthYear?: number }

/** A sign-up (or an unconfirmed log in) waiting for its email code. */
export type PendingCode = {
  email: string
  /** When "Resend code" may be used. */
  resendAfterSeconds: number
}

/** The signed-in account, or null (the API's silent refresh runs first). */
export async function currentUser(): Promise<StoredUser | null> {
  try {
    return toUser(await api.get<Me>("/me"))
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export async function logIn(email: string, password: string, remember: boolean): Promise<StoredUser> {
  return toUser(await api.post<Me>("/auth/login", { email: email.trim(), password, remember }))
}

export type SocialProvider = "google" | "facebook" | "apple"

/** The API has no Apple sign-in yet: "coming soon" for it. */
export const socialReady = (provider: SocialProvider) => provider !== "apple"

/**
 * Google / Facebook (and Apple once the API has it): the whole page goes to the provider (through the API's
 * `start` endpoint) and comes back to `/login?social=<result>`, so this promise never settles: the page is
 * being left. Check `socialReady` first (Apple rejects).
 */
export function socialLogIn(provider: SocialProvider, locale: string): Promise<StoredUser> {
  if (provider === "apple") return Promise.reject(new Error("Apple sign-in is not available yet"))
  // A full page navigation to the API (not a Next.js page), so the lint rule for internal pages does not apply.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = `/api/v1/auth/oauth/${provider}/start?locale=${locale === "km" ? "km" : "en"}`
  return new Promise<StoredUser>(() => undefined)
}

/** Creates the account and emails the code. */
export async function signUp(data: SignupData, language: string): Promise<PendingCode> {
  const sent = await api.post<Schemas["SignupResponse"]>("/auth/signup", { ...data, language })
  return { email: sent.email, resendAfterSeconds: sent.resendAfterSeconds }
}

/** The right code confirms the email and signs in. */
export async function verifyEmail(pending: PendingCode, code: string): Promise<StoredUser> {
  return toUser(await api.post<Me>("/auth/verify", { email: pending.email, code }))
}

export async function resendCode(email: string): Promise<void> {
  await api.post("/auth/resend-code", { email })
}

/** Emails a reset link; resolves with the address it was sent to. */
export async function requestPasswordReset(email: string): Promise<string> {
  await api.post("/auth/forgot-password", { email: email.trim() })
  return email.trim()
}

/** Sets a new password from a reset link (and signs out every device). */
export async function resetPassword(token: string, password: string): Promise<void> {
  await api.post("/auth/reset-password", { token, password })
}

/** Logs this device out. The local state is cleared even when the API cannot be reached. */
export async function logOut(): Promise<void> {
  await api.post("/auth/logout").catch(() => undefined)
  useAppStore.getState().logout()
}
