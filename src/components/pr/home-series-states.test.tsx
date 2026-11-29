import { describe, expect, it } from "vitest"
import { HomeContent } from "@/components/pr/home-content"
import { EpisodesTab } from "@/components/pr/episodes-tab"
import { getSeriesBySlug } from "@/data"
import { renderUi, screen, waitFor, within } from "@/test/render"
import { API, apiError, http, HttpResponse, server } from "@/test/server"

/**
 * Page states (empty, error with Try again, slow) answered by the API mock (MSW). Each test sets its own answer with
 * `server.use`.
 */

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const
const emptyDaily = Object.fromEntries(WEEKDAYS.map((d) => [d, []]))
const emptyFeed = {
  hero: [],
  daily: emptyDaily,
  rankings: { comics: [], novels: [] },
  genres: [],
  byGenre: {},
  novels: [],
  creatorCovers: [],
}
const card = {
  id: "s1",
  slug: "ink-witch",
  title: "Ink Witch",
  type: "comic",
  genre: "Fantasy",
  creator: "Mei Tanaka",
  cover: "/covers/x.svg",
  views: 10,
  likes: 5,
  freeEpisodes: 2,
  fastPassEpisodes: 1,
  totalEpisodes: 3,
  status: "ongoing",
  updateDay: "Mon",
  updateDays: ["Mon"],
  language: ["en"],
  ageRating: "all",
  badges: { isNew: false, up: false },
}

describe("HomeContent: states", () => {
  it("shows the empty boxes when the API has no updates", async () => {
    server.use(http.get(`${API}/home`, () => HttpResponse.json(emptyFeed)))
    renderUi(<HomeContent />)
    expect(await screen.findByText("No updates yet")).toBeInTheDocument()
  })

  it("shows Try again when the feed fails, and Try again loads it", async () => {
    let calls = 0
    server.use(
      http.get(`${API}/home`, () => {
        calls += 1
        return calls === 1 ? apiError(500, "internal_error") : HttpResponse.json({ ...emptyFeed, daily: { ...emptyDaily, Mon: [card] } })
      }),
    )
    const { user } = renderUi(<HomeContent />)
    expect(await screen.findByText("Couldn’t load today’s updates")).toBeInTheDocument()
    await user.click(screen.getAllByRole("button", { name: "Try again" })[0])
    expect(await screen.findByRole("heading", { name: "Daily updates" })).toBeInTheDocument()
    expect(calls).toBeGreaterThanOrEqual(2)
  })

  it("keeps the skeletons while the feed is slow to answer", async () => {
    server.use(http.get(`${API}/home`, () => new Promise(() => undefined)))
    const { container } = renderUi(<HomeContent />)
    await waitFor(() => expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull())
    expect(screen.queryByText("No updates yet")).not.toBeInTheDocument()
  })
})

describe("EpisodesTab: states", () => {
  const series = getSeriesBySlug("glass-compass")
  if (!series) throw new Error("fixture series missing")

  it("says there are no episodes yet when the API lists none", async () => {
    server.use(http.get(`${API}/series/${series.slug}/episodes`, () => HttpResponse.json({ items: [], nextCursor: null })))
    renderUi(<EpisodesTab series={series} onUnlock={() => undefined} />)
    expect(await screen.findByText("No episodes yet")).toBeInTheDocument()
  })

  it("shows an error with Try again when the list fails", async () => {
    server.use(http.get(`${API}/series/${series.slug}/episodes`, () => apiError(500, "internal_error")))
    renderUi(<EpisodesTab series={series} onUnlock={() => undefined} />)
    const alert = await screen.findByRole("alert")
    expect(within(alert).getByRole("button", { name: /try again/i })).toBeInTheDocument()
  })
})
