import { describe, expect, expectTypeOf, it } from "vitest"
import type { ApiBubble, ApiBubbleShape, ApiEnvText, ApiEpisodeOverlay, ApiPanelOverlay, ApiSfx } from "@/lib/api/types"
import type { Bubble, BubbleShape, EnvText, EpisodeOverlay, PanelOverlay, Sfx } from "@/lib/webtoon-overlay"

/**
 * The zod overlay (webtoon-overlay.ts) and the types generated from the API's OpenAPI document (V21-09) must describe
 * the same object: the same field names, and every value the zod schema accepts is a valid API value. Checked by
 * `npm run typecheck` (and the expectTypeOf calls below at test time).
 */
type SameKeys<A, B> = [keyof A] extends [keyof B] ? ([keyof B] extends [keyof A] ? true : false) : false

const sameKeys: [
  SameKeys<EpisodeOverlay, ApiEpisodeOverlay>,
  SameKeys<PanelOverlay, ApiPanelOverlay>,
  SameKeys<Bubble, ApiBubble>,
  SameKeys<EnvText, ApiEnvText>,
  SameKeys<Sfx, ApiSfx>,
  SameKeys<BubbleShape, ApiBubbleShape>,
] = [true, true, true, true, true, true]

describe("overlay types", () => {
  it("the zod types fit the generated API types, field for field", () => {
    expect(sameKeys.every(Boolean)).toBe(true)
    expectTypeOf<EpisodeOverlay>().toExtend<ApiEpisodeOverlay>()
    expectTypeOf<PanelOverlay>().toExtend<ApiPanelOverlay>()
    expectTypeOf<Bubble>().toExtend<ApiBubble>()
    expectTypeOf<EnvText>().toExtend<ApiEnvText>()
    expectTypeOf<Sfx>().toExtend<ApiSfx>()
    expectTypeOf<BubbleShape>().toExtend<ApiBubbleShape>()
  })
})
