"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { adminKeys } from "@/lib/api/keys";
import { useMemo, useState } from "react";
import * as real from "@/lib/api/admin";
import { GENRES } from "@/lib/creator-studio";
import { genreFromSlug } from "@/lib/routes";
import { useAccountEmail } from "@/lib/me";
import { useAppStore } from "@/lib/store";

/** Query keys of the admin pages; every key starts with "admin" so one invalidation refreshes them all. */
const key = (email: string | undefined, ...rest: unknown[]) =>
  adminKeys.list(email, String(rest[0] ?? ""), ...rest.slice(1));

/** The start page's counts. Also tells whether the account may use the admin area (403 when not). */
export function useOverview() {
  const email = useAccountEmail();
  return useQuery({
    queryKey: key(email, "overview"),
    queryFn: real.fetchOverview,
    enabled: !!email,
    retry: false,
  });
}

/** A list that loads more pages on request. */
function usePaged<T>(
  name: string,
  params: unknown[],
  fetchPage: (
    cursor: string | undefined,
  ) => Promise<{ items: T[]; nextCursor?: string | null }>,
) {
  const email = useAccountEmail();
  const query = useInfiniteQuery({
    queryKey: key(email, name, ...params),
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!email,
    retry: false,
  });
  return { ...query, items: query.data?.pages.flatMap((p) => p.items) ?? [] };
}

export const useUsers = (f: real.ListFilter) =>
  usePaged("users", [f.q, f.status], (c) => real.fetchUsers(f, c));
export const useContent = (type: real.ContentType, f: real.ListFilter) =>
  usePaged("content", [type, f.q, f.status], (c) =>
    real.fetchContent(type, f, c),
  );
export const useReports = (status: string | undefined) =>
  usePaged("reports", [status], (c) => real.fetchReports(status, c));
export const useOrders = (f: real.ListFilter) =>
  usePaged("orders", [f.q, f.status], (c) => real.fetchOrders(f, c));
/** Real mode (V21-06): the readers' refund requests waiting for an admin. */
export const useRefundRequests = (status: string | undefined) =>
  usePaged("refund-requests", [status], (c) => real.fetchRefundRequests(status, c));
/** Real mode (V21-06): orders PayWay says were paid but have no coins. */
export const useStuckPayments = (status: string | undefined) =>
  usePaged("stuck-payments", [status], (c) => real.fetchStuckPayments(status, c));
export const useAudit = (action: string | undefined) =>
  usePaged("audit", [action], (c) => real.fetchAudit(action, c));
/** Real mode: the series waiting for review (V21-01), oldest first. */
export const useSeriesReview = () =>
  usePaged("series-review", [], (c) => real.fetchSeriesReview(c));

/** Every admin action changes counts, lists and the audit log: refresh them all afterwards. */
export function useAdminAction<V, R>(run: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.all }),
  });
}

export const actions = real;

// ------------------------------------------------------------------------------------------------
// V2.1 queues (spec §22). The series queue comes from GET /admin/series-review (V21-01); reports, refund requests and
// "Paid but no coins" come from GET /admin/reports, GET /admin/refund-requests and GET /admin/stuck-payments (V21-06),
// read by the pages themselves. Decisions made here are remembered in the store's `adminLog` (id = "<queue item>:<id>"),
// so a decided item leaves the list at once.

export type FlagKind = "contact" | "watermark" | "similar" | "other";
/** An automatic-check finding: `detail` is the handle or the similar title; `text` the raw line for "other". */
export type Flag = { kind: FlagKind; detail?: string; text?: string };

export type QueueSeries = {
  id: string;
  /** The adminLog id of a decision on it; real mode adds the submission time, so a resubmitted series is a new item */
  key: string;
  title: string;
  creator: string;
  format: "comic" | "novel";
  genre: string;
  /** "All ages", "13+", … */
  age: string;
  /** The series' languages (both for a series in two versions) */
  langs: ("en" | "km")[];
  eps: number;
  /** Epoch ms of the submission, or null for "just now" */
  submittedAt: number | null;
  hours: number;
  cover: string;
  summary: string;
  flags: Flag[];
};

/** Loading state of the series queue (the API's pages). */
export type SeriesQueueState = {
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
  /** Real mode: more pages wait */
  hasMore: boolean;
  loadingMore: boolean;
  loadMore: () => void;
};

export type ReportKind = "comment" | "series" | "episode" | "user";
export type Priority = "urgent" | "high" | "normal";

export type QueueReport = {
  id: string;
  kind: ReportKind;
  /** Reason id ("spam", "violence", …) or the API's free text */
  reason: string;
  /** The reported content's label, e.g. "Comment by night_owl_22" */
  target: string;
  /** The reported person ("" when unknown) */
  who: string;
  /** "Midnight Courier · Episode 41"; "" = reported from the reader app */
  where: string;
  /** The reported text; null = not stored ("Content as reported") */
  text: string | null;
  count: number;
  hours: number;
  /** The reporter's note */
  details: string;
  /** The reported account's history; "" = none */
  history: string;
  /** Sent from this device (store `reports`): the reporter's status follows the decision */
  mine: boolean;
  /** Real mode: the API report */
  api?: real.AdminReport;
};

export type PaymentMethod = "khqr" | "aba" | "card";
export type RefundRequest = {
  id: string;
  order: string;
  user: string;
  coins: number;
  bonus: boolean;
  method: PaymentMethod;
  /** ISO date of the request */
  date: string;
  /** The reader's words or a known reason */
  reason: { quote: string } | { key: "double" };
  elig: { kind: "unused" } | { kind: "double" } | { kind: "partial"; spent: number; unused: number };
};
export type StuckPayment = {
  id: string;
  order: string;
  user: string;
  coins: number;
  bonus: boolean;
  /** Coins the reader should have received (pack + bonus) */
  credit: number;
  method: PaymentMethod;
  at: number;
};

/** The decision log id of a queue item. */
export const decisionKey = (
  item: "series" | "report" | "refund" | "stuck",
  id: string,
) => `${item}:${id}`;

const RANK: Record<Priority, number> = { urgent: 0, high: 1, normal: 2 };

/** Spec §22: violence and sexual content first, then harassment, hate, stolen work and impersonation. */
export function priorityOf(reason: string): Priority {
  const id = reason.split(":")[0].trim().toLowerCase();
  if (/violence|sexual/.test(id)) return "urgent";
  if (/harass|hate|copyright|impersonate/.test(id)) return "high";
  return "normal";
}

/** Urgent first, then high, then normal; the newest first within a priority (prototype). */
export const sortReports = (list: QueueReport[]) =>
  [...list].sort((a, b) => RANK[priorityOf(a.reason)] - RANK[priorityOf(b.reason)] || a.hours - b.hours);

const hoursSince = (at: number, now = Date.now()) => Math.max(0, Math.floor((now - at) / 3_600_000));

/** API report → queue row (real mode). The API has no reported person, count or history. */
export function fromApiReport(r: real.AdminReport, now: number): QueueReport {
  return {
    id: r.id,
    kind: r.target.type,
    reason: r.reason,
    target: r.target.title ?? "",
    who: r.accusedName ?? "",
    where: "",
    text: r.target.title ?? null,
    count: 1,
    hours: hoursSince(Date.parse(r.createdAt), now),
    details: r.details ?? "",
    history: "",
    mine: false,
    api: r,
  };
}

/** The API's age ratings as the queue shows them (V21-02: teen 13+, teen16 16+, mature 18+). */
const API_AGE: Record<real.ReviewQueueItem["ageRating"], string> = {
  all: "All ages",
  teen: "13+",
  teen16: "16+",
  mature: "18+",
};

/** API review queue item → queue row (real mode). */
export function fromApiReview(q: real.ReviewQueueItem, now: number): QueueSeries {
  const submittedAt = Date.parse(q.submittedAt);
  return {
    id: q.id,
    key: decisionKey("series", `${q.id}@${q.submittedAt}`),
    title: q.title,
    creator: q.creator,
    format: q.type,
    genre: genreFromSlug(q.genre, GENRES) ?? q.genre,
    age: API_AGE[q.ageRating] ?? q.ageRating,
    langs: q.languages.filter((l): l is "en" | "km" => l === "en" || l === "km"),
    eps: q.episodeCount,
    submittedAt,
    hours: hoursSince(submittedAt, now),
    cover: q.coverUrl ?? "",
    summary: q.summary,
    flags: q.flags.map((f) => ({ kind: f.kind, detail: f.detail ?? undefined })),
  };
}

/**
 * The admin series queue: the series waiting for review (GET /admin/series-review, oldest first), without the
 * series decided here (their call waits out the Undo, then the queue reloads). `seriesTotal` is how many series
 * wait (the overview's count when more pages wait), `oldestHours` how long the oldest one has waited.
 */
export function useAdminQueues() {
  const review = useSeriesReview();
  const overview = useOverview();
  const [now] = useState(() => Date.now());
  const log = useAppStore((s) => s.adminLog);
  const reviewPages = review.data?.pages;
  const apiSeries = useMemo(
    () => (reviewPages ?? []).flatMap((p) => p.items).map((q) => fromApiReview(q, now)),
    [reviewPages, now],
  );
  const series = useMemo(() => {
    const handled = new Set(log.map((d) => d.id));
    return apiSeries.filter((q) => !handled.has(q.key));
  }, [apiSeries, log]);

  const seriesQuery: SeriesQueueState = {
    isPending: review.isPending,
    isError: review.isError,
    refetch: () => void review.refetch(),
    hasMore: !!review.hasNextPage,
    loadingMore: review.isFetchingNextPage,
    loadMore: () => void review.fetchNextPage(),
  };
  const waiting = overview.data?.seriesInReview;
  const seriesTotal = !reviewPages
    ? undefined
    : review.hasNextPage && waiting !== undefined
      ? Math.max(series.length, waiting - (apiSeries.length - series.length))
      : series.length;
  // Oldest first: the first loaded series has waited longest; the overview knows it too when the list is empty here.
  const oldestAt = overview.data?.oldestReviewAt;
  const oldestHours = series.length
    ? series.reduce((m, q) => Math.max(m, q.hours), 0)
    : seriesTotal && oldestAt
      ? hoursSince(Date.parse(oldestAt), now)
      : 0;
  return { series, seriesQuery, seriesTotal, oldestHours };
}

export type AdminQueues = ReturnType<typeof useAdminQueues>;

/**
 * How many of a queue are open, without the ones decided here. With the overview's count (B2) it is exact: that count
 * still includes the decisions made here whose rows the API still lists as open (their call waits out the Undo
 * window), so those are taken off, as for the series and report queues. Without it (an older API) it is the loaded
 * rows, "N+" while more pages wait. `undefined` until it is known.
 */
function openCount(
  open: number | undefined,
  list: { data?: unknown; items: { id: string }[]; hasNextPage?: boolean },
  decided: (id: string) => boolean,
): number | string | undefined {
  const left = list.items.filter((x) => !decided(x.id)).length;
  if (open !== undefined) return Math.max(left, open - (list.items.length - left));
  if (!list.data) return undefined;
  return list.hasNextPage ? `${left}+` : left;
}

/**
 * Real mode (V21-06): how many refund requests and "Paid but no coins" payments are open, without the ones decided
 * here: the overview's `openRefundRequests` / `openStuckPayments` (exact), less the decisions made here that the
 * first page of each list (same lists and cache as /admin/payments) still shows as open.
 */
export function usePaymentCounts() {
  const overview = useOverview();
  const refunds = useRefundRequests("open");
  const stuck = useStuckPayments("open");
  const log = useAppStore((s) => s.adminLog);
  const handled = new Set(log.map((d) => d.id));
  const refundCount = openCount(overview.data?.openRefundRequests, refunds, (id) => handled.has(decisionKey("refund", id)));
  const stuckCount = openCount(overview.data?.openStuckPayments, stuck, (id) => handled.has(decisionKey("stuck", id)));
  return {
    refetch: () => {
      void refunds.refetch();
      void stuck.refetch();
    },
    /** Open refund requests (also the side menu's Payments count, as in the prototype) */
    refunds: refundCount,
    stuck: stuckCount,
    /** The stuck payments left as a number (0 while unknown), for "Fix today" / "All done" */
    stuckLeft: stuckCount === undefined ? 0 : Number.parseInt(String(stuckCount), 10),
  };
}
