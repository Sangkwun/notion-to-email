import { describe, it, expect } from "vitest"
import { renderNotionEmail } from "../src/render"
import { detectLang } from "../src/page/meta"
import type { RenderOptions } from "../src/types"
import type { ExtraData } from "../src/types/internal"
import { block, extraData, list, page, pageChildren, rt } from "./fixtures/coverage"

const paragraph = (id: string, content: string) =>
  block(id, "paragraph", { rich_text: [rt(content)], color: "default" })

const render = (blocks: object[], options?: RenderOptions) =>
  renderNotionEmail(page, list(blocks), {} as ExtraData, options)

const bodyStyle = (html: string) => html.match(/<body style="([^"]*)"/)?.[1] ?? ""

describe("language", () => {
  it("reads Korean and Japanese from the script and leaves Latin text without one", () => {
    expect(detectLang("노션에 쓴 글을 메일로 보냅니다")).toBe("ko")
    expect(detectLang("Notion のページをメールで送ります")).toBe("ja")
    expect(detectLang("Write in Notion, send as email")).toBeUndefined()
    expect(detectLang("Weekly update for the 서울 office and the rest of the team")).toBeUndefined()
  })

  it("sets <html lang> from the page text, or from the option", () => {
    expect(render([paragraph("p1", "이번 주 소식을 전합니다")])).toMatch(/<html lang="ko">/)
    expect(render([paragraph("p1", "This week's news")])).toMatch(/<html>/)
    expect(render([paragraph("p1", "This week's news")], { lang: "en" })).toMatch(/<html lang="en">/)
    expect(render([paragraph("p1", "이번 주 소식")], { lang: false })).toMatch(/<html>/)
  })
})

describe("line breaks", () => {
  it("breaks lines between words, keeping Korean words whole", () => {
    const en = bodyStyle(render([paragraph("p1", "This week's news")]))
    const ko = bodyStyle(render([paragraph("p1", "이번 주 소식을 전합니다")]))
    for (const style of [en, ko]) {
      expect(style).not.toMatch(/break-all|line-break/)
      expect(style).toMatch(/word-wrap:break-word;overflow-wrap:anywhere/)
    }
    expect(en).toMatch(/word-break:normal/)
    expect(ko).toMatch(/word-break:keep-all/)
  })
})

describe("document head", () => {
  it("titles the document with the page title", () => {
    expect(render([])).toMatch(/<title>Notion coverage fixture<\/title>/)
  })
})

describe("headings", () => {
  it("draws Notion's heading levels as <h2> to <h5> under the page's <h1>", () => {
    const html = render(
      (["heading_1", "heading_2", "heading_3", "heading_4"] as const).map((type, i) =>
        block(`h${i}`, type, { rich_text: [rt(type)], color: "default", is_toggleable: false }),
      ),
    )
    expect(html.match(/<h[1-6]\b/g)).toEqual(["<h1", "<h2", "<h3", "<h4", "<h5"])
  })
})

describe("images", () => {
  it("gives every image an alt", () => {
    const html = renderNotionEmail(page, pageChildren, extraData as unknown as ExtraData)
    const images = html.match(/<img\b[^>]*>/g) ?? []
    expect(images.length).toBeGreaterThan(0)
    expect(images.filter((tag) => !/\balt="/.test(tag))).toEqual([])
  })

  it("says whether a to-do is done", () => {
    const html = render([
      block("t1", "to_do", { rich_text: [rt("open")], checked: false, color: "default" }),
      block("t2", "to_do", { rich_text: [rt("done")], checked: true, color: "default" }),
    ])
    expect(html).toMatch(/checkbox-square\.png" alt="☐"/)
    expect(html).toMatch(/check\.png" alt="☑"/)
  })
})

describe("preheader", () => {
  const hidden = (html: string) => html.match(/<div style="display:none[^>]*>([^&]*)/)?.[1]

  it("puts the first line of body text first in the body, hidden", () => {
    const html = render([block("e1", "divider", {}), paragraph("p1", "First line"), paragraph("p2", "Second")])
    expect(hidden(html)).toBe("First line")
    expect(html.indexOf("display:none")).toBeLessThan(html.indexOf("<h1"))
  })

  it("shortens long text and takes the option", () => {
    expect(hidden(render([paragraph("p1", "a".repeat(300))]))).toHaveLength(140)
    expect(hidden(render([paragraph("p1", "First line")], { preheader: "Custom" }))).toBe("Custom")
    expect(render([paragraph("p1", "First line")], { preheader: false })).not.toMatch(/display:none/)
  })

  it("cuts long text between characters, not inside an emoji", () => {
    const cut = hidden(render([paragraph("p1", `${"a".repeat(138)}😀😀😀`)]))!
    expect(Array.from(cut)).toHaveLength(140)
    expect(cut.endsWith("😀…")).toBe(true)
  })

  it("hides it from Outlook on Windows too", () => {
    expect(render([paragraph("p1", "First line")])).toMatch(/<div style="display:none;[^"]*;mso-hide:all;/)
  })
})
