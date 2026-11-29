/**
 * TanStack Query key factory (P5-01). Centralizes all cache keys to ensure consistent caching, prefetching,
 * and invalidation. The keys of the server prefetch (src/lib/api/server.ts) must match the client hooks.
 */

export const catalogKeys = {
  all: ["catalog"] as const,
  home: () => ["home"] as const,
  series: (slug: string) => ["series", slug] as const,
  episodes: (slug: string) => ["episodes", slug] as const,
  episode: (slug: string, n: number) => ["episode", slug, n] as const,
  chapter: (slug: string, n: number) => ["chapter", slug, n] as const,
  rankings: (kind: "comics" | "novels") => ["rankings", kind] as const,
  genre: (genre: string) => ["genre", genre] as const,
  search: (query: string, limit = 8) => ["search", query.trim().toLowerCase(), limit] as const,
}

export const meKeys = {
  all: ["me"] as const,
  profile: (email?: string) => ["profile", email ?? ""] as const,
  viewer: (email: string, slug: string) => ["viewer", email, slug] as const,
  /** Prefix of every `viewer` key of one account (invalidation after a Follow); `email` is kept as given. */
  viewerAll: (email?: string) => ["viewer", email] as const,
  subscriptions: (email: string) => ["subscriptions", email] as const,
  history: (email: string) => ["history", email] as const,
  unlocked: (email: string) => ["unlocked", email] as const,
  follows: (email: string) => ["follows", email] as const,
  devices: (email?: string) => ["devices", email ?? ""] as const,
  /** Prefix of every `devices` key (invalidation after a password change or a device sign-out). */
  devicesAll: ["devices"] as const,
  /** GET /me/settings: the account's theme, reader and alert settings (V21-03). */
  settings: (email: string) => ["settings", email] as const,
  /** GET /me/blocks and GET /me/reports (V21-04). */
  blocks: (email: string) => ["blocks", email] as const,
  reports: (email: string) => ["reports", email] as const,
  /** GET /me/help-votes (V21-07). */
  helpVotes: (email: string) => ["help-votes", email] as const,
}

export const walletKeys = {
  all: ["wallet"] as const,
  balance: (email?: string) => ["wallet", email ?? ""] as const,
  /** The Coins page: the packs plus the account's purchase history. */
  coinsPage: (email?: string) => ["coins-page", email ?? ""] as const,
  /** Prefix of the Coins page key (invalidation once an order ends). */
  coinsPageAll: ["coins-page"] as const,
}

export const commentsKeys = {
  all: ["comments"] as const,
  thread: (kind: "series" | "episode", slug: string) => ["comments", kind, slug] as const,
  threadAccount: (email: string, slug: string) => ["thread", email, slug] as const,
}

export const creatorKeys = {
  all: ["creator"] as const,
  /** GET /creators/{handle} and GET /creator/earnings (V21-05). */
  profile: (handle: string, email?: string) => ["creator", "profile", handle, email ?? ""] as const,
  earnings: (email?: string) => ["creator", "earnings", email ?? ""] as const,
  /** The creator dashboard of the signed-in account (under `all`, so studio changes refresh it). */
  dashboard: (email?: string) => ["creator", "dashboard", email ?? ""] as const,
  series: (email: string, filter: { q?: string; visibility?: string }) =>
    ["creator", "series", email, filter.q, filter.visibility] as const,
  seriesEdit: (email: string, id: string) => ["creator", "series-edit", email, id] as const,
  episodes: (email: string, seriesId: string) => ["creator", "episodes", email, seriesId] as const,
  episodeEdit: (email: string, seriesId: string, n: number) => ["creator", "episode-edit", email, seriesId, n] as const,
}

export const adminKeys = {
  all: ["admin"] as const,
  overview: (email?: string) => ["admin", "overview", email ?? ""] as const,
  list: (email: string | undefined, name: string, ...params: unknown[]) =>
    ["admin", "list", email ?? "", name, ...params] as const,
}

/** The inbox (V21-03): every key starts with "notifications" + the email, so one invalidation refreshes the page and the bell. */
export const notificationKeys = {
  all: (email: string) => ["notifications", email] as const,
  unread: (email: string) => ["notifications", email, "unread-count"] as const,
  list: (email: string, tab: string) => ["notifications", email, "list", tab] as const,
}
