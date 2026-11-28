import { z } from "zod"

/**
 * The text layer of a comic episode imported from a webtoon HTML file (T47, V21-09): speech bubbles, text drawn in the
 * scene ("env") and sound effects, placed in percent of each panel. The limits are the API's (backend records in
 * app.phumreader.series.domain.overlay; `EpisodeOverlay` in the OpenAPI document), so a valid object here is a valid
 * request body there. `overlay-types.test.ts` checks the shapes against the generated types.
 */

/** SVG path data: commands and numbers only (no url(), no script). */
export const PATH_PATTERN = /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]{1,20000}$/

const pct = z.number().min(0).max(100)
const textSize = z.number().min(0.5).max(20)

export const bubbleTypeSchema = z.enum(["dialogue", "thought", "shout", "memory", "narration"])

export const bubbleSchema = z.object({
  type: bubbleTypeSchema,
  text: z.string().max(400),
  x: pct,
  y: pct,
  w: z.number().min(1).max(100),
  size: textSize.nullish(),
  tail: z.enum(["up", "down"]).nullish(),
  tailX: pct.nullish(),
  shape: z.string().min(1).max(40).nullish(),
})

export const envTextSchema = z.object({
  text: z.string().max(400),
  x: pct,
  y: pct,
  size: textSize,
  rot: z.number().min(-180).max(180),
  style: z.enum(["hand", "sign", "screen"]),
  w: z.number().min(1).max(100).nullish(),
})

export const sfxSchema = z.object({
  text: z.string().max(400),
  x: pct,
  y: pct,
  size: textSize,
  rot: z.number().min(-180).max(180),
  w: z.number().min(1).max(100).nullish(),
})

export const panelOverlaySchema = z.object({
  gapAfter: z.number().min(0).max(400),
  bubbles: z.array(bubbleSchema).max(40),
  env: z.array(envTextSchema).max(20),
  sfx: z.array(sfxSchema).max(20),
})

export const bubbleShapeSchema = z.object({
  id: z.string().min(1).max(40),
  w: z.number().gt(0).max(10000),
  h: z.number().gt(0).max(10000),
  p: z.tuple([pct, pct, pct, pct]),
  f: z.string().regex(PATH_PATTERN),
  i: z.string().regex(PATH_PATTERN),
})

export const episodeOverlaySchema = z.object({
  version: z.literal(1),
  names: z
    .array(
      z
        .string()
        .min(1)
        .max(60)
        .refine((s) => s.trim().length > 0)
    )
    .max(50),
  bubbleSize: z.number().min(1).max(10),
  shapes: z.array(bubbleShapeSchema).max(60),
  panels: z.array(panelOverlaySchema).max(100),
})

export type BubbleType = z.infer<typeof bubbleTypeSchema>
export type Bubble = z.infer<typeof bubbleSchema>
export type EnvText = z.infer<typeof envTextSchema>
export type Sfx = z.infer<typeof sfxSchema>
export type PanelOverlay = z.infer<typeof panelOverlaySchema>
export type BubbleShape = z.infer<typeof bubbleShapeSchema>
export type EpisodeOverlay = z.infer<typeof episodeOverlaySchema>
/** What every panel of the episode shares: the names kept on one line, the base text size and the bubble shapes. */
export type OverlayMeta = Pick<EpisodeOverlay, "names" | "bubbleSize" | "shapes">

/** The viewer's base bubble text size (in % of the panel width) when the file names none. */
export const DEFAULT_BUBBLE_SIZE = 3.4
/** gapAfter is in pixels of an 800 px wide strip. */
export const STRIP_WIDTH = 800

export const EMPTY_PANEL_OVERLAY: PanelOverlay = { gapAfter: 0, bubbles: [], env: [], sfx: [] }

/** The panel has text to draw (bubbles, scene text or sound effects). */
export const hasContent = (p: PanelOverlay | undefined | null) => !!p && (p.bubbles.length > 0 || p.env.length > 0 || p.sfx.length > 0)

/** Only the shapes the panels use, each once (the API allows 60). */
export function usedShapes<S extends { id: string }>(shapes: S[], panels: PanelOverlay[]): S[] {
  const used = new Set(panels.flatMap((p) => p.bubbles.flatMap((b) => (b.shape ? [b.shape] : []))))
  const seen = new Set<string>()
  return shapes.filter((s) => used.has(s.id) && !seen.has(s.id) && seen.add(s.id))
}

/**
 * The request body for an episode save: one entry per panel, in order (panels without a layer are empty), or null when
 * no panel has one (null deletes a saved overlay).
 */
export function buildEpisodeOverlay(meta: OverlayMeta | null, panels: (PanelOverlay | undefined)[]): EpisodeOverlay | null {
  if (!meta || !panels.some((p) => p)) return null
  const list = panels.map((p) => p ?? EMPTY_PANEL_OVERLAY)
  return { version: 1, names: meta.names, bubbleSize: meta.bubbleSize, shapes: usedShapes(meta.shapes, list), panels: list }
}
