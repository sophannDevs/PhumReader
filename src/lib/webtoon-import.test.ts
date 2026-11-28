import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { extractJsonLiteral, parseWebtoonHtml, scriptText, srcBasename } from "@/lib/webtoon-import"
import { buildEpisodeOverlay, EMPTY_PANEL_OVERLAY, episodeOverlaySchema } from "@/lib/webtoon-overlay"

const fixture = readFileSync(path.resolve(import.meta.dirname, "../../e2e/fixtures/webtoon/index.html"), "utf8")

/** A viewer page with the given data script (and no shapes). */
const page = (data: string, shapes = "") =>
  `<html><body><script id="km-data">${data}</script>${shapes ? `<script id="km-shapes">${shapes}</script>` : ""}</body></html>`
const panel = (n: number, extra: object = {}) => ({ src: `panel_${n}.png`, bubbles: [], env: [], sfx: [], ...extra })

describe("extractJsonLiteral", () => {
  it("matches brackets and does not stop at a ; or a bracket inside a string", () => {
    const text = `const A = 1;\nconst PANELS = [{"t": "a; b ] } \\" c"}, [1, 2]];\nconst B = {"x": "y"};`
    expect(extractJsonLiteral(text, "PANELS")).toBe(`[{"t": "a; b ] } \\" c"}, [1, 2]]`)
    expect(JSON.parse(extractJsonLiteral(text, "B")!)).toEqual({ x: "y" })
  })

  it("returns null when the name is missing or the brackets never close", () => {
    expect(extractJsonLiteral("const META = {}", "PANELS")).toBeNull()
    expect(extractJsonLiteral(`const PANELS = [{"a": 1}`, "PANELS")).toBeNull()
    // a longer name that ends the same is not the one asked for
    expect(extractJsonLiteral("const MY_PANELS = []", "PANELS")).toBeNull()
  })
})

describe("scriptText and srcBasename", () => {
  it("finds a script by id, with any quotes", () => {
    expect(scriptText(`<script id='km-data' type="text/javascript">X</script>`, "km-data")).toBe("X")
    expect(scriptText(`<script>Y</script>`, "km-data")).toBeNull()
  })

  it("keeps the URL-decoded file name", () => {
    expect(srcBasename("../../05_panels/ep01/panel%20001.png?v=2")).toBe("panel 001.png")
    expect(srcBasename("C:\\art\\p.png")).toBe("p.png")
    expect(srcBasename("bad%E0%A4.png")).toBe("bad%E0%A4.png")
  })
})

describe("parseWebtoonHtml", () => {
  it("reads the fixture: three panels in order, the used shapes only, every bubble type, env and sfx", () => {
    const result = parseWebtoonHtml(fixture)
    if (!result.ok) throw new Error(result.error)
    expect(result.files).toEqual(["panel_001.png", "panel_002.png", "panel_003.png"])
    expect(result.meta.title).toBe("The Lantern Boat")
    const { overlay } = result
    expect(overlay.version).toBe(1)
    expect(overlay.bubbleSize).toBe(3.4)
    expect(overlay.names).toEqual(["សុខា ចាន់", "Dara Vann"])
    expect(overlay.panels).toHaveLength(3)
    expect(overlay.panels.flatMap((p) => p.bubbles.map((b) => b.type)).sort()).toEqual(["dialogue", "dialogue", "memory", "narration", "shout", "thought"])
    // ids become strings; shape 3 is unused and dropped
    expect(overlay.shapes.map((s) => s.id)).toEqual(["1", "2"])
    expect(overlay.panels[1].bubbles[0].shape).toBe("1")
    // a shape that is not in the file falls back to a plain bubble
    expect(overlay.panels[1].bubbles[2].shape).toBeUndefined()
    // a ; and an escaped </script> inside text survive
    expect(overlay.panels[0].bubbles[0].text).toContain("water festival; the river")
    expect(overlay.panels[1].bubbles[1].text).toBe("Grandmother said: </script> is not a spell.")
    expect(overlay.panels[0].gapAfter).toBe(40)
    // a panel without gapAfter gets 0
    expect(overlay.panels[2].gapAfter).toBe(0)
    expect(overlay.panels[1].sfx[0]).toMatchObject({ text: "ប៉ុង!", size: 7, rot: 12 })
    expect(overlay.panels[2].env[0]).toMatchObject({ style: "hand", text: "for Dara" })
    expect(episodeOverlaySchema.safeParse(overlay).success).toBe(true)
  })

  it("never runs the page: script code outside the literals is ignored", () => {
    const html = page(`window.hacked = true; const PANELS = [${JSON.stringify(panel(1))}]; alert(1)`)
    const result = parseWebtoonHtml(html)
    expect(result.ok).toBe(true)
    expect((window as unknown as { hacked?: boolean }).hacked).toBeUndefined()
  })

  it("accepts shapes keyed by id and fills the viewer's defaults", () => {
    const html = page(
      `const PANELS = [${JSON.stringify(panel(1, { bubbles: [{ text: "Hi", shape: 7, tail: "left" }] }))}]`,
      `const SHAPES = {"7": {"w": 10, "h": 10, "p": [1,2,3,4], "f": "M0 0 Z", "i": "M0 0 Z"}}`
    )
    const result = parseWebtoonHtml(html)
    if (!result.ok) throw new Error(result.error)
    expect(result.overlay.panels[0].bubbles[0]).toEqual({ type: "dialogue", text: "Hi", x: 50, y: 50, w: 100, shape: "7" })
    expect(result.overlay.shapes).toEqual([{ id: "7", w: 10, h: 10, p: [1, 2, 3, 4], f: "M0 0 Z", i: "M0 0 Z" }])
    expect(result.overlay.bubbleSize).toBe(3.4)
    expect(result.meta.title).toBe("")
  })

  it("reads the real km_tool one-line BUBBLE_SHAPES script with numeric ids", () => {
    const html = page(
      `const PANELS = [${JSON.stringify(panel(1, { bubbles: [{ text: "Hi", shape: 1 }] }))}]`,
      `const BUBBLE_SHAPES = [{"id":1,"w":180,"h":160,"p":[27.5,17.8,46.3,31.1],"f":"M79 6l16 0z","i":"M81 3l14 0z"}];`
    )
    const result = parseWebtoonHtml(html)
    if (!result.ok) throw new Error(result.error)
    expect(result.overlay.panels[0].bubbles[0].shape).toBe("1")
    expect(result.overlay.shapes).toEqual([{ id: "1", w: 180, h: 160, p: [27.5, 17.8, 46.3, 31.1], f: "M79 6l16 0z", i: "M81 3l14 0z" }])
  })

  it("uses the viewer's size 5 for env and sfx text without a size (missing or null)", () => {
    const html = page(
      `const PANELS = [${JSON.stringify(
        panel(1, {
          env: [{ text: "Shop", style: "sign" }, { text: "Door", style: "hand", size: null }],
          sfx: [{ text: "BANG" }, { text: "pow", size: null }],
        })
      )}]`
    )
    const result = parseWebtoonHtml(html)
    if (!result.ok) throw new Error(result.error)
    expect(result.overlay.panels[0].env.map((e) => e.size)).toEqual([5, 5])
    expect(result.overlay.panels[0].sfx.map((x) => x.size)).toEqual([5, 5])
  })

  it("reports each kind of problem", () => {
    expect(parseWebtoonHtml("<html><body>nothing</body></html>")).toEqual({ ok: false, error: "no_data" })
    expect(parseWebtoonHtml(page("const META = {}"))).toEqual({ ok: false, error: "no_data" })
    expect(parseWebtoonHtml(page("const PANELS = [{src: 'a.png'}]"))).toEqual({ ok: false, error: "bad_json" })
    expect(parseWebtoonHtml(page("const PANELS = []"))).toEqual({ ok: false, error: "no_panels" })
    const many = Array.from({ length: 101 }, (_, i) => panel(i))
    expect(parseWebtoonHtml(page(`const PANELS = ${JSON.stringify(many)}`))).toEqual({ ok: false, error: "too_many_panels" })
    const badType = [panel(1, { bubbles: [{ type: "whisper", text: "x" }] })]
    expect(parseWebtoonHtml(page(`const PANELS = ${JSON.stringify(badType)}`))).toEqual({ ok: false, error: "invalid" })
    const longText = [panel(1, { bubbles: [{ text: "x".repeat(401) }] })]
    expect(parseWebtoonHtml(page(`const PANELS = ${JSON.stringify(longText)}`))).toEqual({ ok: false, error: "invalid" })
    expect(parseWebtoonHtml(page(`const PANELS = [{"bubbles": []}]`))).toEqual({ ok: false, error: "invalid" })
    // a path with anything but path commands is refused
    const unsafe = page(
      `const PANELS = [${JSON.stringify(panel(1, { bubbles: [{ text: "a", shape: 1 }] }))}]`,
      `const SHAPES = [{"id": 1, "w": 10, "h": 10, "p": [0,0,0,0], "f": "url(javascript:x)", "i": "M0 0"}]`
    )
    expect(parseWebtoonHtml(unsafe)).toEqual({ ok: false, error: "invalid" })
  })
})

describe("buildEpisodeOverlay", () => {
  it("sends one entry per panel (empty ones too), only the shapes still used, or null without any layer", () => {
    const result = parseWebtoonHtml(fixture)
    if (!result.ok) throw new Error(result.error)
    const meta = { names: result.overlay.names, bubbleSize: result.overlay.bubbleSize, shapes: result.overlay.shapes }
    // panel 2 (the shaped bubbles) was removed, and a plain image added at the end
    const built = buildEpisodeOverlay(meta, [result.overlay.panels[0], result.overlay.panels[2], undefined])
    expect(built?.panels).toHaveLength(3)
    expect(built?.panels[2]).toEqual(EMPTY_PANEL_OVERLAY)
    expect(built?.shapes).toEqual([])
    expect(buildEpisodeOverlay(meta, [undefined, undefined])).toBeNull()
    expect(buildEpisodeOverlay(null, [result.overlay.panels[0]])).toBeNull()
  })
})
