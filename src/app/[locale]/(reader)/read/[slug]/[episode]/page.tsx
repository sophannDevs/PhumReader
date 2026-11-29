import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound } from "next/navigation"
import { setRequestLocale } from "next-intl/server"
import { getCachedTranslations } from "@/i18n/translations-server"
import { ComicReader, ReaderSkeleton } from "@/components/pr/comic-reader"
import { getSeries, getSeriesBySlug } from "@/data"
import { redirect } from "@/i18n/navigation"
import { fetchSeriesServer } from "@/lib/api/server"
import { routing, type Locale } from "@/i18n/routing"

// Episode 1 of every comic is prerendered; other episodes render on request.
export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    getSeries()
      .filter((s) => s.type === "comic")
      .map((s) => ({ locale, slug: s.slug, episode: "1" }))
  )
}

export async function generateMetadata({ params }: PageProps<"/[locale]/read/[slug]/[episode]">): Promise<Metadata> {
  "use cache"
  const { locale, slug, episode } = await params
  let series = getSeriesBySlug(slug)
  if (!series) {
    const detail = await fetchSeriesServer(slug).catch(() => null)
    if (detail) series = detail.series
  }
  if (!series) return {}
  const t = await getCachedTranslations(locale as Locale, "reader")
  return { title: `${series.title} · ${t("episodeLabel", { n: episode })}` }
}

async function ComicContent({ params }: { params: PageProps<"/[locale]/read/[slug]/[episode]">["params"] }) {
  const { locale, slug, episode } = await params
  setRequestLocale(locale)

  const series = getSeriesBySlug(slug)
  const n = Number(episode)
  if (!Number.isInteger(n) || n < 1) notFound()
  // A web novel opened under /read goes to the novel reader.
  if (series?.type === "novel") redirect({ href: `/novel/${slug}/${n}`, locale })

  return <ComicReader slug={slug} n={n} />
}

export default async function Page({ params }: PageProps<"/[locale]/read/[slug]/[episode]">) {
  const { episode } = await params
  const n = Number(episode)
  if (!Number.isInteger(n) || n < 1) notFound()
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <ComicContent params={params} />
    </Suspense>
  )
}
