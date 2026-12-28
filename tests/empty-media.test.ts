import { describe, it, expect } from "vitest"
import { renderNotionEmail } from "../src/render"
import type { ExtraData } from "../src/types/internal"
import { block, list, page, rt } from "./fixtures/coverage"

const ID = "b3000000-0000-4000-8000-000000000001"
const paragraph = block("b3000000-0000-4000-8000-000000000002", "paragraph", {
  rich_text: [rt("After the media block")],
  color: "default",
})
const render = (type: string, payload: object, options = {}) =>
  renderNotionEmail(
    page,
    list([block(ID, type, { caption: [], ...payload }), paragraph]),
    {} as ExtraData,
    // Without the preheader the text appears only in the body
    { preheader: false, ...options },
  )

describe("media blocks without a usable URL", () => {
  it.each(["image", "video", "file", "pdf", "audio"])("draws nothing for a %s block and goes on", (type) => {
    for (const payload of [
      { type: "external", external: { url: "" } },
      { type: "external" },
      { type: "file", file: { url: "", expiry_time: "2026-11-25T10:00:00.000Z" } },
      { type: "file_upload", file_upload: { id: ID } },
    ]) {
      const html = render(type, { name: "empty", ...payload })
      expect(html).toContain("After the media block")
      expect(html).not.toMatch(/src=""|href=""|undefined/)
      expect(html).not.toMatch(/file_black\.png|playback-play-button|document_|headphones_/)
    }
  })

  it("draws nothing when the image resolver answers with an empty URL", () => {
    const html = render(
      "image",
      { type: "file", file: { url: "https://files.example.com/a.png", expiry_time: "2026-11-25T10:00:00.000Z" } },
      { resolveImageUrl: () => "" },
    )
    expect(html).toContain("After the media block")
    expect(html).not.toContain('src=""')
  })
})

describe("media blocks of a type the API may add later", () => {
  it.each(["image", "video", "file", "pdf", "audio"])("renders a %s block that carries file.url", (type) => {
    const html = render(type, { name: "a", type: "other", file: { url: "https://files.example.com/a.png" } })
    expect(html).toContain("After the media block")
    expect(html).not.toContain("undefined")
  })
})

describe("phone width", () => {
  it.each([
    ["callout", { rich_text: [rt("Note")], color: "default", icon: null }],
    ["code", { rich_text: [rt("const a = 1")], language: "javascript" }],
  ])("draws a %s without width: 100%% on a padded div", (type, payload) => {
    const divStyles = [...render(type, payload).matchAll(/<div style="([^"]*)"/g)].map((m) => m[1]!)
    const padded = divStyles.filter((style) => /(^|;)\s*padding(-left|-right)?:/.test(style))
    expect(padded.length).toBeGreaterThan(0)
    expect(padded.filter((style) => /(^|;)\s*width:\s*100%/.test(style))).toEqual([])
  })
})
