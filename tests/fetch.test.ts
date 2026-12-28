import { describe, it, expect, vi, afterEach } from "vitest"
import { renderFromNotion } from "../src/render"
import { block, list, page, rt } from "./fixtures/coverage"
import { extractPageId } from "../src/page-id"

afterEach(() => vi.unstubAllGlobals())

const paragraph = (id: string, content: string) => block(id, "paragraph", { rich_text: [rt(content)], color: "default" })
const bullet = (id: string, hasChildren: boolean) => block(id, "bulleted_list_item", { rich_text: [rt(id)], color: "default" }, hasChildren)

/** Answers the Notion API from a list of blocks by parent; returns what was asked and the most requests at a time */
function stubNotion(blocks: Record<string, object[]>, answer?: (path: string) => Response | undefined) {
  const asked: string[] = []
  let running = 0
  const stats = { asked, most: 0 }
  vi.stubGlobal("fetch", async (url: string | URL) => {
    const path = new URL(url).pathname.replace("/v1/", "")
    asked.push(path)
    stats.most = Math.max(stats.most, ++running)
    await new Promise((resolve) => setTimeout(resolve, 1))
    running--
    const special = answer?.(path)
    if (special) return special
    const parent = path.match(/^blocks\/(.+)\/children$/)?.[1]
    return Response.json(parent ? list(blocks[parent] ?? []) : { ...page, id: path.split("/")[1] })
  })
  return stats
}
const render = () => renderFromNotion({ pageId: "root", token: "t", options: { preheader: false } })
const failure = (status: number, code: string) =>
  Response.json({ object: "error", status, code, message: code }, { status, headers: { "retry-after": "0" } })

describe("reading a page", () => {
  it("asks for at most 10 things at a time and draws every toggle", async () => {
    const toggles = Array.from({ length: 60 }, (_, i) => block(`t${i}`, "toggle", { rich_text: [rt(`Toggle ${i}`)], color: "default" }, true))
    const stats = stubNotion({ root: toggles, ...Object.fromEntries(toggles.map((_, i) => [`t${i}`, [paragraph(`p${i}`, `Inside ${i}`)]])) })
    const { html } = await render()
    expect(html.match(/>Inside \d+</g)).toHaveLength(60)
    expect(stats.most).toBeLessThanOrEqual(10)
  })

  it("asks once for a page that many links lead to", async () => {
    const links = ["l1", "l2", "l3"].map((id) => block(id, "link_to_page", { type: "page_id", page_id: "other" }))
    const { asked } = stubNotion({ root: links })
    await render()
    expect(asked.filter((path) => path === "pages/other")).toHaveLength(1)
  })

  it("waits and tries again when Notion says too many requests", async () => {
    let refused = 0
    stubNotion({ root: [paragraph("p", "Here")] }, (path) => (path.includes("children") && refused++ < 3 ? failure(429, "rate_limited") : undefined))
    expect((await render()).html).toContain(">Here<")
  })

  it("fails rather than leave parts out when the limit stays", async () => {
    const link = block("l1", "link_to_page", { type: "page_id", page_id: "other" })
    stubNotion({ root: [link] }, (path) => (path === "pages/other" ? failure(429, "rate_limited") : undefined))
    await expect(render()).rejects.toMatchObject({ code: "rate_limited" })
  })

  it("fails when the answer to too many requests is no Notion error, and asks for nothing more", async () => {
    const toggles = Array.from({ length: 35 }, (_, i) => block(`t${i}`, "toggle", { rich_text: [rt("T")], color: "default" }, true))
    const { asked } = stubNotion({ root: toggles }, (path) =>
      path.startsWith("blocks/t") ? new Response("slow down", { status: 429, headers: { "retry-after": "0" } }) : undefined,
    )
    await expect(render()).rejects.toMatchObject({ status: 429 })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(asked.filter((path) => path === "blocks/t34/children")).toHaveLength(0)
  })

  it("keeps all of the meeting notes or fails", async () => {
    const meeting = block("m1", "transcription", { title: [rt("Sync")], status: "notes_ready", children: { summary_block_id: "s1", notes_block_id: "n1" } })
    const toggle = (id: string) => block(id, "toggle", { rich_text: [rt(id)], color: "default" }, true)
    const blocks = { root: [meeting], s1: [toggle("a"), toggle("b")], a: [paragraph("pa", "Inside a")], b: [paragraph("pb", "Inside b")], n1: [] }
    stubNotion(blocks, (path) => (path === "blocks/n1/children" ? failure(404, "object_not_found") : undefined))
    const { html } = await render()
    expect(html).toContain(">Inside a<")
    expect(html).toContain(">Inside b<")
    stubNotion(blocks, (path) => (path === "blocks/a/children" ? failure(404, "object_not_found") : undefined))
    await expect(render()).rejects.toMatchObject({ code: "object_not_found" })
  })

  it("draws a link to a page that the connection can't open", async () => {
    const link = block("l1", "link_to_page", { type: "page_id", page_id: "other" })
    stubNotion({ root: [link] }, (path) => (path === "pages/other" ? failure(404, "object_not_found") : undefined))
    expect((await render()).html).toContain('href="https://www.notion.so/other"')
  })

  it("draws content nested 14 levels deep", async () => {
    const levels = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [i === 0 ? "root" : `n${i}`, [bullet(`n${i + 1}`, i < 13)]]))
    stubNotion(levels)
    expect((await render()).html).toContain(">n14<")
  })
})

describe("page ID on the command line", () => {
  const ID = "0123456789abcdef0123456789abcdef"
  const DASHED = "01234567-89ab-cdef-0123-456789abcdef"

  it.each([
    ID,
    DASHED,
    `My-Page-${ID}`,
    `https://www.notion.so/team/My-Page-${ID}?pvs=4`,
    `https://www.notion.so/${DASHED}/`,
    `https://www.notion.so/My-Page-${ID}?p=`,
    `https://www.notion.so/team/ffffffffffffffffffffffffffffffff?v=eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee&p=${ID}&pm=s`,
  ])("finds it in %s", (input) => {
    expect(extractPageId(input)).toBe(ID)
  })

  it("leaves anything else as given", () => {
    expect(extractPageId("abc123")).toBe("abc123")
    expect(extractPageId("f" + ID)).toBe("f" + ID)
  })
})
