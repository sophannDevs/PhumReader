import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"
import { setRequestLocale } from "next-intl/server"
import { getCachedTranslations } from "@/i18n/translations-server"
import { NovelReader, NovelSkeleton } from "@/components/pr/novel-reader"
import { getSeries, getSeriesBySlug } from "@/data"
import { redirect } from "@/i18n/navigation"
import { fetchSeriesServer } from "@/lib/api/server"
import { routing, type Locale } from "@/i18n/routing"

// Chapter 1 of every novel is prerendered; other chapters render on request.
export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    getSeries()
      .filter((s) => s.type === "novel")
      .map((s) => ({ locale, slug: s.slug, chapter: "1" }))
  )
}

export async function generateMetadata({ params }: PageProps<"/[locale]/novel/[slug]/[chapter]">): Promise<Metadata> {
  "use cache"
  const { locale, slug, chapter } = await params
  let series = getSeriesBySlug(slug)
  if (!series) {
    const detail = await fetchSeriesServer(slug).catch(() => null)
    if (detail) series = detail.series
  }
  if (!series) return {}
  const t = await getCachedTranslations(locale as Locale, "reader")
  return { title: `${series.title} · ${t("chapterLabel", { n: chapter })}` }
}

async function NovelContent({ params }: { params: PageProps<"/[locale]/novel/[slug]/[chapter]">["params"] }) {
  const { locale, slug, chapter } = await params
  setRequestLocale(locale)

  const series = getSeriesBySlug(slug)
  const n = Number(chapter)
  if (!Number.isInteger(n) || n < 1) notFound()
  // A comic opened under /novel goes to the comic reader.
  if (series?.type === "comic") redirect({ href: `/read/${slug}/${n}`, locale })

  return <NovelReader slug={slug} n={n} />
}

export default async function Page({ params }: PageProps<"/[locale]/novel/[slug]/[chapter]">) {
  const { chapter } = await params
  const n = Number(chapter)
  if (!Number.isInteger(n) || n < 1) notFound()
  return (
    <Suspense fallback={<NovelSkeleton />}>
      <NovelContent params={params} />
    </Suspense>
  )
}
