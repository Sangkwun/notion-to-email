import { describe, it, expect } from "vitest"
import { renderNotionEmail } from "../src/render"
import type { ExtraData } from "../src/types/internal"
import { block, children, list, mention, page, rt } from "./fixtures/coverage"

const render = (richText: object[]) =>
  renderNotionEmail(page, list([block("t1", "toggle", { rich_text: richText, color: "default" })]), {} as ExtraData)

const anchorsNest = (html: string) => {
  let depth = 0
  for (const tag of html.match(/<\/?a\b/g) ?? []) {
    depth += tag === "<a" ? 1 : -1
    if (depth > 1) return true
  }
  return false
}

describe("toggle label", () => {
  it("links a plain label to Notion", () => {
    const html = render([rt("Plain")])
    expect(html).toMatch(/<a [^>]*href="https:\/\/www.notion.so\/Coverage-fixture-[^"]*"[^>]*><span[^>]*>Plain<\/span><\/a>/)
  })

  it("does not nest a page mention's link inside the toggle's link", () => {
    const html = render([
      rt("See "),
      mention({ type: "page", page: { id: "p1" } }, "Project plan", "https://www.notion.so/p1"),
      rt(" first"),
    ])
    expect(anchorsNest(html)).toBe(false)
    expect(html).toContain('href="https://www.notion.so/p1"')
    expect(html).toContain("> first</span>")
  })

  it("does not nest a text link inside the toggle's link", () => {
    expect(anchorsNest(render([rt("Docs", "https://example.com/docs")]))).toBe(false)
  })
})

describe("toggle contents", () => {
  const paragraph = (id: string, content: string) =>
    block(id, "paragraph", { rich_text: [rt(content)], color: "default", icon: null })
  const toggle = (id: string, label: string, hasChildren: boolean) =>
    block(id, "toggle", { rich_text: [rt(label)], color: "default" }, hasChildren)
  const heading = (level: number, hasChildren: boolean, isToggleable = true) =>
    block("h", `heading_${level}`, { rich_text: [rt("Title")], color: "default", is_toggleable: isToggleable }, hasChildren)

  const icons = (html: string) => html.match(/triangle(-down)?\.png/g) ?? []
  const count = (html: string, part: string) => html.split(part).length - 1

  it("draws the contents of a toggle, and of a toggle inside it, with the triangle down", () => {
    const html = renderNotionEmail(page, list([toggle("outer", "Outer", true)]), {
      outer: children([paragraph("p1", "First level"), toggle("inner", "Inner", true)]),
      inner: children([paragraph("p2", "Second level")]),
    } as unknown as ExtraData)
    expect(count(html, "First level")).toBe(1)
    expect(count(html, "Second level")).toBe(1)
    expect(icons(html)).toEqual(["triangle-down.png", "triangle-down.png"])
  })

  it.each([1, 2, 3, 4])("draws the contents of a level %i toggle heading once, after its title", (level) => {
    const html = renderNotionEmail(page, list([heading(level, true)]), {
      h: children([paragraph("p1", "Under the heading")]),
    } as unknown as ExtraData)
    expect(count(html, "Under the heading")).toBe(1)
    expect(html.split(">Title<")[1]).toContain("Under the heading")
    expect(icons(html)).toEqual(["triangle-down.png"])
  })

  it("keeps the triangle sideways when there is nothing to show", () => {
    const html = renderNotionEmail(
      page,
      list([toggle("t1", "Empty", false), toggle("t2", "Not fetched", true), toggle("t3", "Image without a URL", true), heading(2, false)]),
      { t3: children([block("i", "image", { type: "external", external: { url: "" }, caption: [] })]) } as unknown as ExtraData,
    )
    expect(icons(html)).toEqual(Array(4).fill("triangle.png"))
  })
})
