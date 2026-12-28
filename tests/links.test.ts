import { describe, it, expect, vi } from "vitest"
import { renderNotionEmail } from "../src/render"
import { extractPageIcon } from "../src/utils"
import { block, list, mention, page, rt } from "./fixtures/coverage"
import { renderBlocks } from "./helpers"

const PUBLIC = { public_url: "https://team.notion.site/Page-1" }
const linkedPage = (title: object[], extra: object = {}) => ({
  type: "page",
  info: { ...page, id: "p2", icon: null, url: "https://www.notion.so/p2", public_url: null, properties: { title: { id: "title", type: "title", title } }, ...extra },
})
const database = (extra: object = {}) => ({
  type: "database",
  info: { object: "database", id: "d1", title: [rt("Tasks")], url: "https://www.notion.so/d1", public_url: null, ...extra },
})

describe("link to a page or database", () => {
  const toPage = block("l1", "link_to_page", { type: "page_id", page_id: "aaaabbbb-0000-4000-8000-00000000cccc" })
  const toDatabase = block("l1", "link_to_page", { type: "database_id", database_id: "ddddeeee-0000-4000-8000-00000000ffff" })

  it("draws a database with its title", () => {
    const html = renderBlocks([toDatabase], { l1: database() })
    expect(html).toContain('href="https://www.notion.so/d1"')
    expect(html).toContain(">Tasks</a>")
    expect(html).not.toContain("Not supported")
  })

  it("leads to the page or database itself when it can't be read", () => {
    expect(renderBlocks([toPage])).toContain('href="https://www.notion.so/aaaabbbb00004000800000000000cccc"')
    expect(renderBlocks([toDatabase])).toContain('href="https://www.notion.so/ddddeeee00004000800000000000ffff"')
  })

  it("leads to a database of which only the ID is known", () => {
    const partial = { d1: { type: "database", info: { object: "database", id: "d1" } }, l1: { type: "database", info: { object: "database", id: "dd-11" } } }
    const html = renderBlocks([block("d1", "child_database", { title: "Tasks" }), toDatabase], partial)
    expect(html).toContain('href="https://www.notion.so/d1"')
    expect(html).toContain('href="https://www.notion.so/dd11"')
  })

  it("puts no link inside the link when the title mentions a page", () => {
    const title = [rt("About "), mention({ type: "page", page: { id: "p3" } }, "Plan", "https://www.notion.so/p3")]
    const html = renderBlocks([toPage], { l1: linkedPage(title) })
    expect(html).toContain(">About Plan</p>")
    expect(html).not.toContain("https://www.notion.so/p3")
  })
})

describe("addresses on a published page", () => {
  it("uses the published address for the header button, placeholders and toggles", () => {
    const html = renderBlocks(
      [block("b1", "breadcrumb", {}), block("aa-bb", "toggle", { rich_text: [rt("T")], color: "default" })], {}, {}, PUBLIC,
    )
    expect(html).not.toContain(page.url)
    expect(html).toContain('href="https://team.notion.site/Page-1#aabb"')
  })

  it("uses the published address of a child database", () => {
    const child = block("d1", "child_database", { title: "Tasks" })
    expect(renderBlocks([child], { d1: database({ public_url: "https://team.notion.site/d1" }) })).toContain('href="https://team.notion.site/d1"')
    expect(renderBlocks([child])).toContain('href="https://www.notion.so/d1"')
  })
})

describe("files", () => {
  const file = (payload: object) => block("ff-01", "file", { name: "Plan.pdf", caption: [rt("The plan")], ...payload })

  it("links an uploaded file to its block, since its own address expires", () => {
    const html = renderBlocks([file({ type: "file", file: { url: "https://s3.example.com/x?X-Amz-Expires=3600", expiry_time: "2026-11-25T10:00:00.000Z" } })])
    expect(html).toContain(`href="${page.url}#ff01"`)
    expect(html).not.toMatch(/X-Amz|Expires/)
  })

  it("links an external file to itself and draws the caption", () => {
    const html = renderBlocks([file({ type: "external", external: { url: "https://example.com/plan.pdf" } })])
    expect(html).toContain('href="https://example.com/plan.pdf"')
    expect(html).toContain(">The plan</span>")
  })
})

describe("SVG images", () => {
  const svg = block("i1", "image", { type: "external", external: { url: "https://example.com/a.svg" }, caption: [rt("Logo")] })

  it("keeps the caption with the placeholder and hides both together", () => {
    expect(renderBlocks([svg])).toContain(">Logo</span>")
    expect(renderBlocks([svg], {}, { onUnsupportedBlock: "hide" })).not.toContain("Logo")
  })
})

describe("onUnsupportedBlock", () => {
  it("gets the type of the block", () => {
    const seen = vi.fn(() => "")
    renderBlocks(
      [
        block("i1", "image", { type: "external", external: { url: "https://example.com/a.svg" }, caption: [] }),
        block("b1", "breadcrumb", {}),
      ],
      {},
      { onUnsupportedBlock: seen },
    )
    expect(seen.mock.calls).toEqual([["unknown"], ["breadcrumb"]])
  })
})

describe("table of contents", () => {
  it("lists the headings without page_root_blocks in the pre-fetched data", () => {
    const blocks = [
      block("t", "table_of_contents", { color: "default" }),
      block("h", "heading_1", { rich_text: [rt("Chapter")], color: "default", is_toggleable: false }),
    ]
    const html = renderNotionEmail(page, list(blocks), {}, { preheader: false })
    expect(html.match(/>Chapter</g)).toHaveLength(2)
    expect(html).not.toContain("No headings found")
  })
})

describe("page icon", () => {
  it("is the picture of a custom emoji", () => {
    const icon = { type: "custom_emoji", custom_emoji: { id: "e1", name: "bufo", url: "https://example.com/bufo.png" } }
    expect(extractPageIcon({ ...page, icon } as never)).toBe("https://example.com/bufo.png")
  })
})
