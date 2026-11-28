import {
  DEFAULT_BUBBLE_SIZE,
  episodeOverlaySchema,
  usedShapes,
  type EpisodeOverlay,
} from "@/lib/webtoon-overlay"

/**
 * Reads a webtoon viewer page (the km_tool export: `index.html` with `<script id="km-data">` holding `const META = {…}`
 * and `const PANELS = […]`, and `<script id="km-shapes">` holding the bubble shapes) into an episode overlay (T47).
 * The scripts are never run: each `const NAME =` literal is cut out by matching brackets (strings and escapes
 * skipped) and read with JSON.parse, then checked with the API's limits.
 */

/** The largest HTML file the import reads. */
export const MAX_HTML_BYTES = 3 * 1024 * 1024
export const MAX_IMPORT_PANELS = 100

export type ImportError = "no_data" | "bad_json" | "invalid" | "too_many_panels" | "no_panels"

export type ImportMeta = { title: string }

export type ImportResult =
  | { ok: true; meta: ImportMeta; overlay: EpisodeOverlay; files: string[] }
  | { ok: false; error: ImportError }

/** The text inside `<script id="…">`; the file is never parsed as a page and nothing in it runs. */
export function scriptText(html: string, id: string): string | null {
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const attr = m[1].match(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i)
    if (attr && (attr[1] ?? attr[2] ?? attr[3]) === id) return m[2]
  }
  return null
}

const OPEN: Record<string, string> = { "{": "}", "[": "]" }

/**
 * The JSON value after `const NAME =` (or let / var), found by matching brackets: a `;` or `]` inside a string does not
 * end it. Returns the text of the literal, or null when there is no such declaration or its brackets never close.
 */
export function extractJsonLiteral(text: string, name: string): string | null {
  const decl = new RegExp(`(?:^|[^\\w$.])(?:const|let|var)\\s+${name.replace(/[$]/g, "\\$")}\\s*=\\s*`, "m")
  const m = decl.exec(text)
  if (!m) return null
  const start = m.index + m[0].length
  const first = text[start]
  if (!(first in OPEN)) {
    // A plain value (number, string, true…): up to the end of the statement.
    const end = text.slice(start).search(/[;\n]/)
    return text.slice(start, end < 0 ? undefined : start + end).trim() || null
  }
  const stack: string[] = []
  let quote: string | null = null
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === "\\") i++
      else if (c === quote) quote = null
      continue
    }
    if (c === '"' || c === "'" || c === "`") quote = c
    else if (c in OPEN) stack.push(OPEN[c])
    else if (c === "}" || c === "]") {
      if (stack.pop() !== c) return null
      if (!stack.length) return text.slice(start, i + 1)
    }
  }
  return null
}

/** The last part of a panel's src, URL-decoded ("../../05_panels/ep01/panel%20001.png" -> "panel 001.png"). */
export function srcBasename(src: string): string {
  const path = src.split(/[?#]/)[0]
  const base = path.slice(Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1)
  try {
    return decodeURIComponent(base)
  } catch {
    return base
  }
}

// ---------------------------------------------------------------- the file's own shapes, made to fit the API's

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : v)
const optional = (v: unknown) => (v === null || v === undefined || v === "" ? undefined : num(v))
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

/** A bubble as the API takes it: the viewer's defaults (dialogue, centred) filled in; an unknown tail is no tail. */
function bubbleOf(raw: unknown, shapeIds: Set<string>) {
  const b = obj(raw)
  const shape = b.shape === null || b.shape === undefined || b.shape === "" ? undefined : String(b.shape)
  return {
    type: b.type ?? "dialogue",
    text: b.text ?? "",
    x: num(b.x ?? 50),
    y: num(b.y ?? 50),
    w: num(b.w ?? 100),
    size: optional(b.size),
    tail: b.tail === "up" || b.tail === "down" ? b.tail : undefined,
    tailX: optional(b.tailX),
    // A bubble whose shape is not in the file is drawn as a plain bubble.
    shape: shape && shapeIds.has(shape) ? shape : undefined,
  }
}

/** The viewer's env/sfx text size when the file names none (its editor uses `builtSize || 5`). */
const DEFAULT_TEXT_SIZE = 5

const envOf = (raw: unknown) => {
  const e = obj(raw)
  return { text: e.text ?? "", x: num(e.x ?? 50), y: num(e.y ?? 50), size: num(e.size ?? DEFAULT_TEXT_SIZE), rot: num(e.rot ?? 0), style: e.style, w: optional(e.w) }
}

const sfxOf = (raw: unknown) => {
  const s = obj(raw)
  return { text: s.text ?? "", x: num(s.x ?? 50), y: num(s.y ?? 50), size: num(s.size ?? DEFAULT_TEXT_SIZE), rot: num(s.rot ?? 0), w: optional(s.w) }
}

/** The shapes list: an array of `{id, w, h, p, f, i}`, or an object keyed by id. Ids become strings. */
function shapesOf(raw: unknown) {
  const entries: [string | undefined, unknown][] = Array.isArray(raw) ? raw.map((s) => [undefined, s]) : Object.entries(obj(raw))
  return entries.map(([key, value]) => {
    const s = obj(value)
    return { ...s, id: String(s.id ?? key ?? ""), w: num(s.w), h: num(s.h), p: list(s.p).map(num) }
  })
}

function parseJson(text: string | null): { ok: true; value: unknown } | { ok: false } {
  if (text === null) return { ok: false }
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch {
    return { ok: false }
  }
}

const SHAPE_NAMES = ["SHAPES", "BUBBLE_SHAPES", "KM_SHAPES"]

/** Reads the viewer page. It is never run; see the module comment. */
export function parseWebtoonHtml(html: string): ImportResult {
  const data = scriptText(html, "km-data")
  if (data === null) return { ok: false, error: "no_data" }
  const panelsText = extractJsonLiteral(data, "PANELS")
  const metaText = extractJsonLiteral(data, "META")
  if (panelsText === null) return { ok: false, error: "no_data" }
  const panelsJson = parseJson(panelsText)
  const metaJson = metaText === null ? { ok: true as const, value: {} } : parseJson(metaText)
  const shapesScript = scriptText(html, "km-shapes")
  const shapesText = shapesScript === null ? null : (SHAPE_NAMES.map((n) => extractJsonLiteral(shapesScript, n)).find((t) => t !== null) ?? null)
  const shapesJson = shapesText === null ? { ok: true as const, value: [] } : parseJson(shapesText)
  if (!panelsJson.ok || !metaJson.ok || !shapesJson.ok) return { ok: false, error: "bad_json" }
  if (!Array.isArray(panelsJson.value)) return { ok: false, error: "invalid" }

  const rawPanels = panelsJson.value
  if (!rawPanels.length) return { ok: false, error: "no_panels" }
  if (rawPanels.length > MAX_IMPORT_PANELS) return { ok: false, error: "too_many_panels" }

  const meta = obj(metaJson.value)
  const shapes = shapesOf(shapesJson.value)
  const shapeIds = new Set(shapes.map((s) => s.id))
  const files = rawPanels.map((p) => (typeof obj(p).src === "string" ? srcBasename(obj(p).src as string) : ""))
  if (files.some((f) => !f)) return { ok: false, error: "invalid" }

  const panels = rawPanels.map((raw) => {
    const p = obj(raw)
    return {
      gapAfter: num(p.gapAfter ?? 0),
      bubbles: list(p.bubbles).map((b) => bubbleOf(b, shapeIds)),
      env: list(p.env).map(envOf),
      sfx: list(p.sfx).map(sfxOf),
    }
  })
  const names = [...new Set(list(meta.names).filter((n): n is string => typeof n === "string" && n.trim().length > 0))]
  const size = num(meta.bubbleSize ?? DEFAULT_BUBBLE_SIZE)

  const parsed = episodeOverlaySchema.safeParse({ version: 1, names, bubbleSize: size, shapes: [], panels })
  if (!parsed.success) return { ok: false, error: "invalid" }
  // Only the shapes a bubble uses are kept (and checked).
  const kept = episodeOverlaySchema.shape.shapes.safeParse(usedShapes(shapes, parsed.data.panels))
  if (!kept.success) return { ok: false, error: "invalid" }

  const title = typeof meta.title === "string" ? meta.title.trim() : ""
  return { ok: true, meta: { title }, overlay: { ...parsed.data, shapes: kept.data }, files }
}
