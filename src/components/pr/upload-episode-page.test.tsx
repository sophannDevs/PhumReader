import { readFileSync } from "node:fs"
import path from "node:path"
import { toast } from "sonner"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { UploadEpisodePage } from "@/components/pr/upload-episode-page"
import { onOrAfter } from "@/lib/creator-studio"
import { addDays, formatShortDate, ictDate, weekdayOf } from "@/lib/format"
import { useAppStore } from "@/lib/store"
import { fill } from "@/test/fill"
import { setSearch } from "@/test/navigation"
import { renderUi, screen, waitFor, within } from "@/test/render"
import { API, apiError, http, HttpResponse, server } from "@/test/server"

// T47: the images' upload is the API's own (tested elsewhere); here every file is 800 px wide and "uploads" at once.
vi.mock("@/lib/api/uploads", async (original) => ({
  ...(await original<typeof import("@/lib/api/uploads")>()),
  readSize: vi.fn(async () => ({ width: 800, height: 1000 })),
  uploadImage: vi.fn(async (file: File) => ({ id: `up-${file.name}` })),
}))

/**
 * Upload episode in real mode (V21-02): a new chapter starts from the series' next update day, release hour and Fast
 * Pass switch, and one left at the series' Fast Pass takes it from the series (`useSeriesFastPass`).
 */

const card = {
  id: "s1",
  slug: "night-market",
  title: "Night Market",
  type: "novel",
  genre: "Drama",
  creator: "Sokha",
  cover: "/covers/x.svg",
  views: 10,
  likes: 5,
  freeEpisodes: 0,
  fastPassEpisodes: 0,
  totalEpisodes: 0,
  status: "ongoing",
  updateDay: "Mon",
  updateDays: ["Mon", "Thu"],
  language: ["km"],
  ageRating: "all",
  badges: { isNew: false, up: false },
}
const edit = (over: Record<string, unknown> = {}) => ({
  id: "s1",
  slug: "night-market",
  title: "Night Market",
  type: "novel",
  genre: "drama",
  secondGenre: null,
  languages: ["km"],
  summary: "Stalls open at dusk in Phnom Penh, and one of them sells memories instead of noodles.",
  tags: [],
  ageRating: "all",
  status: "ongoing",
  breakMessage: null,
  updateDays: ["Mon", "Thu"],
  releaseHour: 20,
  fastPass: { on: true, ahead: 3 },
  commentsEnabled: true,
  coverUrl: "/covers/x.svg",
  bannerUrl: null,
  visibility: "published",
  review: null,
  ...over,
})
const dashboard = { creator: true, name: "Sokha", series: [], totals: { views: 0, likes: 0, earnedCoins: 0 } }
const signIn = () => useAppStore.getState().login({ name: "Sokha", email: "sokha@example.com", roles: ["READER", "CREATOR"] })

/** Serves the creator's one series; the new chapter's body is handed to `onCreate`. */
function serve(series: object, onCreate: (body: Record<string, unknown>) => void) {
  setSearch("series=s1")
  server.use(
    http.get(`${API}/creator/dashboard`, () => HttpResponse.json(dashboard)),
    http.get(`${API}/creator/series`, () => HttpResponse.json([{ series: card, visibility: "published", subscribers: 0, comments: 0, review: null }])),
    http.get(`${API}/creator/series/s1`, () => HttpResponse.json(series)),
    http.get(`${API}/creator/series/s1/episodes`, () => HttpResponse.json([])),
    http.post(`${API}/creator/series/s1/episodes`, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>
      onCreate(body)
      const publish = body.publish as { mode: string; at?: string }
      return HttpResponse.json(
        { number: 1, title: body.title, status: publish.mode, publishedAt: publish.at ?? null, panels: [], blocks: [], commentsEnabled: true },
        { status: 201 },
      )
    }),
  )
}

/** "Mon, Nov 23" as the form shows a date. */
const dayDate = (iso: string) => `${weekdayOf(iso)}, ${formatShortDate(iso, "en")}`
/** The first Monday or Thursday from tomorrow (ICT): the date the form starts with. */
const nextUpdate = () => {
  const tomorrow = addDays(ictDate(Date.now()), 1)
  return [onOrAfter("Mon", tomorrow), onOrAfter("Thu", tomorrow)].sort()[0]
}

/**
 * A title and 320 words. The title goes in with `fill` (click + paste): typing it key by key re-rendered the whole page
 * on every key (about 0.5 s for 16 keys), and no test here checks the title per key.
 */
async function fillChapter(user: ReturnType<typeof renderUi>["user"]) {
  await fill(user, await screen.findByLabelText(/Chapter title/), "The Memory Stall")
  await user.click(screen.getByRole("textbox", { name: "Chapter text" }))
  await user.paste("word ".repeat(320))
}

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
})

// A margin on top of `fillChapter`'s paste, not instead of it: these tests take under 1 s alone but ran 4–5 times
// slower in the full suite (the first one also loads the page's modules), up to 4.9 s against Vitest's default 5 s.
describe("UploadEpisodePage: defaults from the series (real API)", { timeout: 15_000 }, () => {
  it("starts on the next update day at the series' release hour with its Fast Pass, and sends useSeriesFastPass", async () => {
    signIn()
    let body: Record<string, unknown> | undefined
    serve(edit(), (b) => (body = b))
    const { user } = renderUi(<UploadEpisodePage />)
    const date = nextUpdate()
    expect(await screen.findByLabelText("Date")).toHaveAttribute("data-value", date)
    expect(screen.getByLabelText("Time (ICT)")).toHaveAttribute("data-value", "20")
    expect(screen.getByRole("switch", { name: "Fast Pass" })).toBeChecked()
    // Two update days, 3 ahead: free after ceil(3 × 7 ÷ 2) = 11 days, the same rule the API uses.
    expect(screen.getByText(`Readers pay 5 coins to read early. Free for everyone on ${dayDate(addDays(date, 11))}.`)).toBeInTheDocument()

    await fillChapter(user)
    await user.click(screen.getByRole("button", { name: `Schedule for ${dayDate(date)}` }))
    expect(await screen.findByRole("heading", { name: "Chapter 1 is scheduled" })).toBeInTheDocument()
    expect(body?.useSeriesFastPass).toBe(true)
    expect(body?.fastPass).toBeUndefined()
    // 8:00 PM in Cambodia is 13:00 UTC.
    expect(body?.publish).toEqual({ mode: "scheduled", at: `${date}T13:00:00.000Z` })
  })

  it("a series with Fast Pass off starts with the switch off; turning it on sends 5 coins and the series' days", async () => {
    signIn()
    let body: Record<string, unknown> | undefined
    serve(edit({ fastPass: { on: false, ahead: 2 }, releaseHour: 12 }), (b) => (body = b))
    const { user } = renderUi(<UploadEpisodePage />)
    const fastPass = await screen.findByRole("switch", { name: "Fast Pass" })
    expect(fastPass).not.toBeChecked()
    expect(screen.getByText("Free for everyone when it’s released.")).toBeInTheDocument()
    expect(screen.getByLabelText("Time (ICT)")).toHaveAttribute("data-value", "12")

    await user.click(fastPass)
    await fillChapter(user)
    await user.click(screen.getByRole("button", { name: /^Schedule for / }))
    await waitFor(() => expect(body).toBeDefined())
    // Two update days, 2 ahead: ceil(2 × 7 ÷ 2) = 7 days.
    expect(body?.fastPass).toEqual({ priceCoins: 5, freeAfterDays: 7 })
    expect(body?.useSeriesFastPass).toBeNull()
  })

  it("Publish now with the switch left as the series has it (off) is a free chapter from the series", async () => {
    signIn()
    let body: Record<string, unknown> | undefined
    serve(edit({ fastPass: { on: false, ahead: 3 } }), (b) => (body = b))
    const { user } = renderUi(<UploadEpisodePage />)
    await user.click(await screen.findByRole("radio", { name: /Publish now/ }))
    await fillChapter(user)
    await user.click(screen.getByRole("button", { name: "Publish chapter" }))
    await waitFor(() => expect(body).toBeDefined())
    expect(body?.useSeriesFastPass).toBe(true)
    expect(body?.fastPass).toBeUndefined()
    expect(body?.publish).toEqual({ mode: "now" })
  })
})

// ---------------------------------------------------------------- T47: import a webtoon HTML episode

const webtoonDir = path.resolve(import.meta.dirname, "../../../e2e/fixtures/webtoon")
const htmlFile = () => new File([readFileSync(path.join(webtoonDir, "index.html"))], "index.html", { type: "text/html" })
const pngFile = (n: number, name = `panel_00${n}.png`) => new File([readFileSync(path.join(webtoonDir, `panel_00${n}.png`))], name, { type: "image/png" })

/** A comic series; the new episode's body is handed to `onCreate`, or the save fails with `fail`. */
function serveComic(onCreate: (body: Record<string, unknown>) => void, fail?: () => Response) {
  setSearch("series=s1")
  server.use(
    http.get(`${API}/creator/dashboard`, () => HttpResponse.json(dashboard)),
    http.get(`${API}/creator/series`, () =>
      HttpResponse.json([{ series: { ...card, type: "comic" }, visibility: "published", subscribers: 0, comments: 0, review: null }]),
    ),
    http.get(`${API}/creator/series/s1`, () => HttpResponse.json(edit({ type: "comic" }))),
    http.get(`${API}/creator/series/s1/episodes`, () => HttpResponse.json([])),
    http.post(`${API}/creator/series/s1/episodes`, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>
      onCreate(body)
      if (fail) return fail()
      return HttpResponse.json({ number: 1, title: body.title, status: "published", publishedAt: null, panels: [], blocks: [], commentsEnabled: true }, { status: 201 })
    }),
  )
}

/** Opens the import dialog and picks the files in it. */
async function importFiles(user: ReturnType<typeof renderUi>["user"], files: File[]) {
  await user.click(await screen.findByRole("button", { name: "Import from webtoon HTML" }))
  const dialog = await screen.findByRole("dialog", { name: "Import a webtoon episode" })
  await user.upload(dialog.querySelector<HTMLInputElement>("[data-testid=webtoon-files]")!, files)
  return dialog
}

describe("UploadEpisodePage: import from webtoon HTML (T47)", { timeout: 15_000 }, () => {
  beforeEach(() => {
    let n = 0
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:test-${++n}`)
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined)
  })

  it("imports the panels in the file's order with their text, prefills the title and sends the overlay", async () => {
    signIn()
    let body: Record<string, unknown> | undefined
    serveComic((b) => (body = b))
    const { user } = renderUi(<UploadEpisodePage />)
    // the images arrive in another order, with an unrelated file
    const dialog = await importFiles(user, [pngFile(3), pngFile(1), htmlFile(), pngFile(2), pngFile(1, "cover.png")])
    expect(await within(dialog).findByRole("status")).toHaveTextContent("3 of 3 panels found")
    expect(within(dialog).getByText("Not used: cover.png")).toBeInTheDocument()
    await user.click(within(dialog).getByRole("button", { name: "Import 3 panels" }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith("Imported 3 panels with their text")

    const list = screen.getByRole("list", { name: "Images in reading order" })
    expect(within(list).getAllByText(/^panel_00\d\.png$/).map((el) => el.textContent)).toEqual(["panel_001.png", "panel_002.png", "panel_003.png"])
    expect(screen.getByLabelText(/Episode title/)).toHaveValue("The Lantern Boat")
    // the phone preview draws the text layer
    expect(await screen.findAllByText("ប៉ុង!")).not.toHaveLength(0)

    // moving a panel takes its text with it
    await user.click(screen.getByRole("button", { name: "Move panel_003.png up" }))
    await user.click(await screen.findByRole("radio", { name: /Publish now/ }))
    await user.click(screen.getByRole("button", { name: "Publish episode" }))
    await waitFor(() => expect(body).toBeDefined())
    expect(body?.imageUploadIds).toEqual(["up-panel_001.png", "up-panel_003.png", "up-panel_002.png"])
    const overlay = body?.overlay as { panels: { sfx: { text: string }[]; env: { text: string }[] }[]; shapes: { id: string }[]; bubbleSize: number; names: string[] }
    expect(overlay.panels).toHaveLength(3)
    expect(overlay.panels[1].sfx[0].text).toBe("SPLASH")
    expect(overlay.panels[2].sfx[0].text).toBe("ប៉ុង!")
    expect(overlay.shapes.map((x) => x.id)).toEqual(["1", "2"])
    expect(overlay.bubbleSize).toBe(3.4)
    expect(overlay.names).toEqual(["សុខា ចាន់", "Dara Vann"])
  })

  it("a missing image blocks the import; a second .html or none is refused", async () => {
    signIn()
    serveComic(() => undefined)
    const { user } = renderUi(<UploadEpisodePage />)
    const dialog = await importFiles(user, [htmlFile(), pngFile(1), pngFile(2)])
    expect(await within(dialog).findByRole("status")).toHaveTextContent("2 of 3 panels found")
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Missing: panel_003.png. Add these images to import the episode.")
    expect(within(dialog).getByRole("button", { name: "Import 3 panels" })).toBeDisabled()

    await user.upload(dialog.querySelector<HTMLInputElement>("[data-testid=webtoon-files]")!, [pngFile(1)])
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Choose one .html file together with the images.")
    await user.upload(dialog.querySelector<HTMLInputElement>("[data-testid=webtoon-files]")!, [htmlFile(), new File(["x"], "other.html", { type: "text/html" })])
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Choose only one .html file.")
    await user.upload(dialog.querySelector<HTMLInputElement>("[data-testid=webtoon-files]")!, [new File(["<html></html>"], "index.html", { type: "text/html" })])
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("This file isn’t a webtoon episode we can read.")
    // the folder picker lists a whole folder
    expect(dialog.querySelector("[data-testid=webtoon-folder]")).toHaveAttribute("webkitdirectory")
  })

  it("asks before replacing images already in the list", async () => {
    signIn()
    serveComic(() => undefined)
    const { user } = renderUi(<UploadEpisodePage />)
    await screen.findByRole("button", { name: "Import from webtoon HTML" })
    await user.upload(document.querySelector<HTMLInputElement>("input[type=file][accept='image/jpeg,image/png']")!, [pngFile(1, "mine.png")])
    expect(await screen.findByText("mine.png")).toBeInTheDocument()
    const dialog = await importFiles(user, [htmlFile(), pngFile(1), pngFile(2), pngFile(3)])
    expect(await within(dialog).findByText("This replaces the 1 image already in the list.")).toBeInTheDocument()
    await user.click(within(dialog).getByRole("button", { name: "Import 3 panels" }))
    expect(screen.queryByText("mine.png")).not.toBeInTheDocument()
    expect(within(screen.getByRole("list", { name: "Images in reading order" })).getAllByRole("listitem")).toHaveLength(3)
  })

  it("the API's overlay errors are explained", async () => {
    signIn()
    serveComic(() => undefined, () => apiError(422, "overlay_mismatch", { fields: { overlay: "overlay_mismatch" } }))
    const { user } = renderUi(<UploadEpisodePage />)
    const dialog = await importFiles(user, [htmlFile(), pngFile(1), pngFile(2), pngFile(3)])
    await user.click(await within(dialog).findByRole("button", { name: "Import 3 panels" }))
    await user.click(await screen.findByRole("radio", { name: /Publish now/ }))
    await user.click(screen.getByRole("button", { name: "Publish episode" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("The text layer doesn’t match the images. Import the episode again."))
  })

  it("editing an episode puts its saved text layer back on the panels and sends it again", async () => {
    signIn()
    serveComic(() => undefined)
    setSearch("series=s1&ep=1")
    const overlay = {
      version: 1,
      names: [],
      bubbleSize: 3.4,
      shapes: [],
      panels: [
        { gapAfter: 0, bubbles: [{ type: "dialogue", text: "Hello", x: 50, y: 50, w: 40 }], env: [], sfx: [] },
        { gapAfter: 0, bubbles: [], env: [], sfx: [] },
      ],
    }
    let put: Record<string, unknown> | undefined
    const saved = {
      number: 1,
      title: "One",
      status: "published",
      publishedAt: "2026-11-01T11:00:00Z",
      panels: [
        { uploadId: "u1", url: "/panels/a.png", width: 800, height: 1000 },
        { uploadId: "u2", url: "/panels/b.png", width: 800, height: 1000 },
      ],
      blocks: [],
      commentsEnabled: true,
      overlay,
    }
    server.use(
      http.get(`${API}/creator/series/s1/episodes/1`, () => HttpResponse.json(saved)),
      http.put(`${API}/creator/series/s1/episodes/1`, async ({ request }) => {
        put = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(saved)
      }),
    )
    const { user } = renderUi(<UploadEpisodePage />)
    expect(await screen.findByText(/Text layer/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Move Image 2 up" }))
    await user.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() => expect(put).toBeDefined())
    expect(put?.imageUploadIds).toEqual(["u2", "u1"])
    expect((put?.overlay as typeof overlay).panels.map((p) => p.bubbles.length)).toEqual([0, 1])
  })
})
