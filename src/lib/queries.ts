"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"
import type { Genre } from "@/data"
import { catalogKeys, creatorKeys, walletKeys } from "@/lib/api/keys"
import * as real from "@/lib/api/catalog"
import * as realAccount from "@/lib/api/account"
import * as realCoins from "@/lib/api/coins"
import { useHydrated, useUser } from "@/lib/store"

export const useHome = () =>
  useQuery({
    queryKey: catalogKeys.home(),
    queryFn: () => real.fetchHome(),
  })

export const useSeries = (slug: string, enabled = true) =>
  useQuery({
    queryKey: catalogKeys.series(slug),
    queryFn: () => real.fetchSeries(slug),
    enabled,
  })

export const useEpisodes = (slug: string) =>
  useQuery({
    queryKey: catalogKeys.episodes(slug),
    queryFn: () => real.fetchEpisodes(slug),
  })

export const useEpisode = (slug: string, n: number) =>
  useQuery({
    queryKey: catalogKeys.episode(slug, n),
    queryFn: () => real.fetchEpisode(slug, n),
  })

export const useChapter = (slug: string, n: number) =>
  useQuery({
    queryKey: catalogKeys.chapter(slug, n),
    queryFn: () => real.fetchChapter(slug, n),
  })

export const useRankings = (kind: "comics" | "novels") =>
  useQuery({
    queryKey: catalogKeys.rankings(kind),
    queryFn: () => real.fetchRankings(kind),
  })

export const useGenre = (genre: Genre) =>
  useQuery({
    queryKey: catalogKeys.genre(genre),
    queryFn: () => real.fetchGenre(genre),
  })

/**
 * `limit` defaults to 8 (the API allows up to 20). `enabled` (default true) holds the request back; `keepPrevious`
 * keeps the last results on screen while the next query loads (the ⌘K search).
 */
export const useSearchSeries = (query: string, limit = 8, opts: { enabled?: boolean; keepPrevious?: boolean } = {}) =>
  useQuery({
    queryKey: catalogKeys.search(query, limit),
    queryFn: () => real.search(query, limit),
    enabled: opts.enabled ?? true,
    placeholderData: opts.keepPrevious ? keepPreviousData : undefined,
  })

/** The Coins page: the API's packs plus the reader's own purchase history. */
export const useCoinsPage = () => {
  const user = useUser()
  const hydrated = useHydrated()
  const email = hydrated ? user?.email : undefined
  return useQuery({
    queryKey: walletKeys.coinsPage(email),
    queryFn: () => realCoins.fetchCoinsPage(!!email),
    enabled: hydrated,
  })
}

/** The creator dashboard: the signed-in account's own series. */
export const useCreator = () => {
  const user = useUser()
  const hydrated = useHydrated()
  const email = hydrated ? user?.email : undefined
  return useQuery({
    queryKey: creatorKeys.dashboard(email),
    queryFn: realAccount.fetchCreator,
    enabled: !!email,
  })
}
