import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { keepNames, PanelWithOverlay } from "@/components/pr/panel-overlay"
import type { OverlayMeta, PanelOverlay } from "@/lib/webtoon-overlay"

const meta: OverlayMeta = {
  names: ["សុខា ចាន់", "Dara Vann"],
  bubbleSize: 3,
  shapes: [{ id: "1", w: 200, h: 100, p: [10, 20, 30, 40], f: "M0 0 H200 V100 H0 Z", i: "M0 0 H200 V100 H0 Z M2 2 V98 H198 V2 Z" }],
}
const overlay: PanelOverlay = {
  gapAfter: 0,
  bubbles: [
    { type: "dialogue", text: "Hello Dara Vann", x: 30, y: 40, w: 50, tail: "up", tailX: 20 },
    { type: "thought", text: "សុខា ចាន់ គិត", x: 60, y: 20, w: 40 },
    { type: "shout", text: "<b>no html</b>", x: 50, y: 70, w: 40, shape: "1", size: 5 },
    { type: "narration", text: "Later", x: 50, y: 5, w: 80, tail: "down" },
  ],
  env: [{ text: "OPEN", x: 80, y: 10, size: 3, rot: -8, style: "sign" }],
  sfx: [{ text: "ប៉ុង!", x: 70, y: 80, size: 7, rot: 12 }],
}
const panel = { src: "/panels/a.png", alt: "Page one", width: 800, height: 1200 }

describe("PanelWithOverlay", () => {
  it("draws the image with its text in reading order: bubbles, then scene text, then sound effects", () => {
    const { container } = render(<PanelWithOverlay panel={panel} overlay={overlay} meta={meta} sizes="800px" />)
    expect(screen.getByRole("img", { name: "Page one" })).toBeInTheDocument()
    const layer = container.querySelector("[data-panel-overlay]")!
    const texts = Array.from(layer.querySelectorAll("img ~ div > div")).map((el) => el.textContent)
    expect(texts).toEqual(["Hello Dara Vann", "សុខា ចាន់ គិត", "<b>no html</b>", "Later", "OPEN", "ប៉ុង!"])
  })

  it("puts text in as text only, never as markup", () => {
    const { container } = render(<PanelWithOverlay panel={panel} overlay={overlay} meta={meta} sizes="800px" />)
    expect(container.querySelector("b")).toBeNull()
    expect(screen.getByText("<b>no html</b>")).toBeInTheDocument()
  })

  it("marks Khmer text lang=km and hides the shapes, tails and dots from screen readers", () => {
    const { container } = render(<PanelWithOverlay panel={panel} overlay={overlay} meta={meta} sizes="800px" />)
    expect(screen.getByText("ប៉ុង!")).toHaveAttribute("lang", "km")
    expect(screen.getByText(/គិត/)).toHaveAttribute("lang", "km")
    expect(screen.getByText("OPEN")).not.toHaveAttribute("lang")
    const decorations = container.querySelectorAll("svg, [data-bubble] > span")
    // one shape, one tail (dialogue), two thought dots; the narration box has no tail
    expect(decorations).toHaveLength(4)
    decorations.forEach((el) => expect(el).toHaveAttribute("aria-hidden"))
  })

  it("places and sizes each item in percent of the panel, the shape around the text", () => {
    const { container } = render(<PanelWithOverlay panel={panel} overlay={overlay} meta={meta} sizes="800px" />)
    const wrapper = container.firstElementChild as HTMLElement
    expect(wrapper.style.getPropertyValue("--bubble-fs")).toBe("3cqw")
    // shout size: round(3 × 4 ÷ 3.4, 1)
    expect(wrapper.style.getPropertyValue("--shout-fs")).toBe("3.5cqw")
    const dialogue = container.querySelector<HTMLElement>("[data-bubble=dialogue]")!
    expect(dialogue.style.left).toBe("30%")
    expect(dialogue.style.top).toBe("40%")
    expect(dialogue.style.maxWidth).toBe("50%")
    expect((dialogue.querySelector("span") as HTMLElement).style.left).toBe("20%")
    const shout = screen.getByText("<b>no html</b>")
    expect(shout.style.fontSize).toBe("5cqw")
    // p = [top 10, right 20, bottom 30, left 40]: fw = 0.4, fh = 0.6
    const svg = shout.querySelector("svg") as SVGElement
    expect(svg.getAttribute("viewBox")).toBe("0 0 200 100")
    expect(svg.getAttribute("preserveAspectRatio")).toBe("none")
    expect(svg.style.left).toBe("-100%")
    expect(svg.style.top).toBe("-16.67%")
    expect(svg.style.width).toBe("250%")
    expect(svg.style.height).toBe("166.67%")
    expect(screen.getByText("ប៉ុង!").style.transform).toBe("translate(-50%, -50%) rotate(12deg)")
  })

  it("an unknown shape id draws a plain bubble; no overlay draws just the image", () => {
    const plain: PanelOverlay = { gapAfter: 0, bubbles: [{ type: "dialogue", text: "Hi", x: 50, y: 50, w: 50, shape: "9" }], env: [], sfx: [] }
    const { container, rerender } = render(<PanelWithOverlay panel={panel} overlay={plain} meta={meta} sizes="800px" />)
    expect(container.querySelector("svg")).toBeNull()
    expect(screen.getByText("Hi")).toBeInTheDocument()
    rerender(<PanelWithOverlay panel={panel} sizes="800px" />)
    expect(container.querySelector("[data-panel-overlay]")).toBeNull()
    expect(screen.getByRole("img", { name: "Page one" })).toBeInTheDocument()
  })
})

describe("keepNames", () => {
  it("joins the longest names first", () => {
    expect(keepNames("Dara Vann and Dara", ["Dara", "Dara Vann"])).toBe("Dara Vann and Dara")
  })
})
