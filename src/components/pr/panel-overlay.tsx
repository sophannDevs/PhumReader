import { Battambang, Fasthand, Koulen } from "next/font/google"
import Image from "next/image"
import type { CSSProperties } from "react"
import { cn } from "@/lib/utils"
import { DEFAULT_BUBBLE_SIZE, type Bubble, type BubbleShape, type OverlayMeta, type PanelOverlay } from "@/lib/webtoon-overlay"
import s from "./panel-overlay.module.css"

// The webtoon lettering fonts (T47), as the km_tool viewer uses them. Not preloaded: the browser fetches them only
// when a text layer is drawn. Until then (or for letters a font lacks) the stacks in panel-overlay.module.css fall to
// Kantumruy Pro (--font-khmer) rather than to a metric-adjusted Arial.
const bold = Koulen({ weight: "400", subsets: ["khmer"], preload: false, display: "swap", adjustFontFallback: false, variable: "--font-ov-bold" })
const khmer = Battambang({
  weight: ["400", "700"],
  subsets: ["khmer"],
  preload: false,
  display: "swap",
  adjustFontFallback: false,
  variable: "--font-ov-khmer",
})
const hand = Fasthand({ weight: "400", subsets: ["khmer"], preload: false, display: "swap", adjustFontFallback: false, variable: "--font-ov-hand" })

const KHMER = /[ក-៿]/
const langOf = (text: string) => (KHMER.test(text) ? "km" : undefined)

/** Keeps each of the episode's names on one line: its spaces become no-break spaces. */
export function keepNames(text: string, names: string[]): string {
  let out = text
  for (const name of [...names].sort((a, b) => b.length - a.length)) {
    if (name.includes(" ")) out = out.split(name).join(name.replace(/ /g, " "))
  }
  return out
}

/** The shape's SVG around the text: the padding `p` (top, right, bottom, left, in %) is where the text sits. */
function shapeBox(shape: BubbleShape): CSSProperties {
  const [pt, pr, pb, pl] = shape.p
  const fw = Math.max(0.22, (100 - pl - pr) / 100)
  const fh = Math.max(0.2, (100 - pt - pb) / 100)
  const pct = (n: number) => `${n.toFixed(2)}%`
  return { left: pct((-(pl / 100) / fw) * 100), top: pct((-(pt / 100) / fh) * 100), width: pct(100 / fw), height: pct(100 / fh) }
}

/** The thought bubble's two trailing dots: [down, left, size] in em. */
const DOTS = [
  [0.9, 1.2, 0.5],
  [1.6, 0.4, 0.32],
] as const

function BubbleView({ bubble, shape, names }: { bubble: Bubble; shape?: BubbleShape; names: string[] }) {
  const style: CSSProperties = { left: `${bubble.x}%`, top: `${bubble.y}%`, maxWidth: `${bubble.w}%` }
  if (bubble.size) style.fontSize = `${bubble.size}cqw`
  const plain = !shape
  return (
    <div className={cn(s.bubble, s[bubble.type], shape && s.hasShape)} style={style} lang={langOf(bubble.text)} data-bubble={bubble.type}>
      {shape ? (
        <svg className={s.shape} style={shapeBox(shape)} viewBox={`0 0 ${shape.w} ${shape.h}`} preserveAspectRatio="none" aria-hidden focusable="false">
          <path fill="#fff" fillRule="evenodd" d={shape.f} />
          <path fill="#111" fillRule="evenodd" d={shape.i} />
        </svg>
      ) : null}
      {keepNames(bubble.text, names)}
      {plain && bubble.type === "thought"
        ? DOTS.map(([dy, dx, size]) => (
            <span key={dy} aria-hidden className={s.dot} style={{ width: `${size}em`, height: `${size}em`, bottom: `${-dy}em`, left: `${30 - dx * 4}%` }} />
          ))
        : null}
      {plain && bubble.tail && bubble.type !== "narration" && bubble.type !== "thought" ? (
        <span aria-hidden className={cn(s.tail, bubble.tail === "up" && s.up)} style={{ left: `${bubble.tailX ?? 50}%` }} />
      ) : null}
    </div>
  )
}

export type OverlayPanel = { src: string; alt: string; width?: number; height?: number }

/**
 * One comic panel with its text layer on top (T47): bubbles, text in the scene and sound effects, placed in percent of
 * the panel and sized in cqw so they scale with it. Text goes in as text only. Screen readers get the bubbles, then
 * the scene text, then the sound effects; the shapes, tails and dots are hidden from them.
 */
export function PanelWithOverlay({
  panel,
  overlay,
  meta,
  sizes,
  priority = false,
  className,
  style,
}: {
  panel: OverlayPanel
  overlay?: PanelOverlay | null
  meta?: OverlayMeta | null
  sizes: string
  priority?: boolean
  className?: string
  style?: CSSProperties
}) {
  const base = meta?.bubbleSize ?? DEFAULT_BUBBLE_SIZE
  const names = meta?.names ?? []
  const shapes = new Map((meta?.shapes ?? []).map((shape) => [shape.id, shape]))
  const local = panel.src.startsWith("blob:") || panel.src.startsWith("data:")
  const layer = overlay && (overlay.bubbles.length || overlay.env.length || overlay.sfx.length)
  const vars = { "--bubble-fs": `${base}cqw`, "--shout-fs": `${Math.round(((base * 4) / 3.4) * 10) / 10}cqw` } as CSSProperties
  return (
    <div className={cn(s.panel, bold.variable, khmer.variable, hand.variable, className)} style={{ ...vars, ...style }} data-panel-overlay={layer ? "" : undefined}>
      <Image
        src={panel.src}
        alt={panel.alt}
        width={panel.width || 800}
        height={panel.height || 1200}
        sizes={sizes}
        priority={priority}
        unoptimized={local}
        className="block h-auto w-full"
      />
      {layer ? (
        <div className={s.layer}>
          {overlay.bubbles.map((b, i) => (
            <BubbleView key={`b${i}`} bubble={b} shape={b.shape ? shapes.get(b.shape) : undefined} names={names} />
          ))}
          {overlay.env.map((e, i) => (
            <div
              key={`e${i}`}
              className={cn(s.env, s[e.style])}
              lang={langOf(e.text)}
              style={{ left: `${e.x}%`, top: `${e.y}%`, fontSize: `${e.size}cqw`, transform: `translate(-50%, -50%) rotate(${e.rot}deg)`, maxWidth: e.w ? `${e.w}%` : undefined }}
            >
              {keepNames(e.text, names)}
            </div>
          ))}
          {overlay.sfx.map((x, i) => (
            <div
              key={`s${i}`}
              className={s.sfx}
              lang={langOf(x.text)}
              style={{ left: `${x.x}%`, top: `${x.y}%`, fontSize: `${x.size}cqw`, transform: `translate(-50%, -50%) rotate(${x.rot}deg)`, maxWidth: x.w ? `${x.w}%` : undefined }}
            >
              {keepNames(x.text, names)}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
