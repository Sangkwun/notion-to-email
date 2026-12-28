import { describe, it, expect, vi, afterEach } from "vitest"
import { decodeEntities, fetchBookmarkMeta, parseBookmarkMeta } from "../src/bookmark-meta"
import { block, rt } from "./fixtures/coverage"
import { renderBlocks } from "./helpers"

afterEach(() => vi.unstubAllGlobals())

describe("bookmark details", () => {
  const URL = "https://example.com/blog/post"
  const parse = (html: string) => parseBookmarkMeta(html, URL)

  it("reads a title with quotes and character references", () => {
    expect(parse(`<meta property="og:title" content="Don't stop the music">`).ogTitle).toBe("Don't stop the music")
    expect(parse(`<meta content='Say "hi"' property='og:title'>`).ogTitle).toBe('Say "hi"')
    expect(parse(`<meta property="og:title" content="Tom &amp; Jerry &#8211; &#x1F600;">`).ogTitle).toBe("Tom & Jerry – 😀")
    expect(parse("<title>\n  Tom &amp; Jerry </title>").ogTitle).toBe("Tom & Jerry")
  })

  it("keeps the query of an image and resolves relative addresses", () => {
    const meta = parse(`<META name=og:image content="/i.png?w=1200&amp;h=630"><link rel="shortcut icon" href="../favicon.ico">`)
    expect(meta.ogImage).toEqual([{ url: "https://example.com/i.png?w=1200&h=630" }])
    expect(meta.favicon).toBe("https://example.com/favicon.ico")
  })

  it("falls back to the address without a title and leaves out what is missing", () => {
    expect(parse("<p>hello</p>")).toEqual({ ogTitle: URL, ogDescription: "", ogImage: undefined, favicon: undefined, requestUrl: URL })
    expect(decodeEntities("&unknown; &#0; &amp;amp;")).toBe("&unknown; &#0; &amp;")
  })

  it("does not hang on broken HTML", () => {
    const started = performance.now()
    for (const broken of ["<meta x='", "<meta ", "<title ", "<meta " + "a".repeat(2000), `<meta x="' `]) {
      parse(broken.repeat(20_000).slice(0, 2_000_000))
    }
    expect(performance.now() - started).toBeLessThan(5000)
  })

  it("keeps a whole icon address when the bookmark's own address is none", () => {
    const info = { ogTitle: "Post", requestUrl: "example.com/post", favicon: "https://example.com/f.ico" }
    const html = renderBlocks([block("b1", "bookmark", { url: "example.com/post", caption: [] })], { b1: { type: "bookmark", info } })
    expect(html).toContain('src="https://example.com/f.ico"')
  })

  it("reads the encoding that the page names", async () => {
    // "안녕" in EUC-KR
    const body = new Uint8Array([...new TextEncoder().encode('<meta charset="euc-kr"><title>'), 0xbe, 0xc8, 0xb3, 0xe7, ...new TextEncoder().encode("</title>")])
    vi.stubGlobal("fetch", async () => new Response(body, { headers: { "content-type": "text/html" } }))
    expect((await fetchBookmarkMeta(URL)).ogTitle).toBe("안녕")
  })

  it("shows the address for an error page and an address that can't be read", async () => {
    vi.stubGlobal("fetch", async () => new Response("<title>Just a moment...</title>", { status: 403 }))
    expect(await fetchBookmarkMeta(URL)).toEqual({ ogTitle: URL, requestUrl: URL })
    vi.unstubAllGlobals()
    expect(await fetchBookmarkMeta("example.com/post")).toEqual({ ogTitle: "example.com/post", requestUrl: "example.com/post" })
  })
})

describe("bookmark card", () => {
  const bookmark = (url: string, caption: object[] = []) => block("b1", "bookmark", { url, caption })

  it("draws a card for an address without a scheme instead of failing", () => {
    const info = { ogTitle: "example.com/post", requestUrl: "example.com/post", favicon: "/favicon.ico" }
    expect(renderBlocks([bookmark("example.com/post")], { b1: { type: "bookmark", info } })).toContain(">example.com/post</span>")
  })

  it("draws nothing without an address", () => {
    const html = renderBlocks([bookmark("")])
    expect(html).not.toContain('href=""')
    expect(html).not.toContain("border-radius:0.625em")
  })

  it("puts the links inside the cells and gives the image a width, for Outlook", () => {
    const info = { ogTitle: "Post", ogDescription: "About", ogImage: [{ url: "/i.png" }], favicon: "/f.ico", requestUrl: "https://example.com/post" }
    const html = renderBlocks([bookmark("https://example.com/post", [rt("Note")])], { b1: { type: "bookmark", info } })
    expect(html).not.toMatch(/<a [^>]*><table/)
    expect(html).toMatch(/<img [^>]*src="https:\/\/example.com\/i.png"/)
    expect(html.match(/<img [^>]*i\.png"[^>]*>/)![0]).toContain('width="240" height="106"')
    // One link for the text and one for the image: each is a long tracking address in the web service's emails
    expect(html.match(/href="https:\/\/example.com\/post"/g)).toHaveLength(2)
    expect(html).toContain('src="https://example.com/f.ico"')
    expect(html).toContain(">Note</span>")
  })
})
