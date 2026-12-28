import { describe, it, expect } from "vitest"
import type { RichTextItemResponse } from "@notionhq/client/build/src/api-endpoints"
import { renderRichText } from "../src/richtext"
import { Color } from "../src/constants"
import { formatDate } from "../src/richtext/mention"
import { mention } from "./fixtures/coverage"

const render = (item: object) => renderRichText(item as RichTextItemResponse, Color.Default)

describe("mentions", () => {
  it("links a page mention's title to its Notion URL", () => {
    const html = render(
      mention({ type: "page", page: { id: "p1" } }, "Project plan", "https://www.notion.so/p1"),
    )
    expect(html).toContain('href="https://www.notion.so/p1"')
    expect(html).toContain(">Project plan</span>")
  })

  it("links a database mention's title to its Notion URL", () => {
    const html = render(
      mention({ type: "database", database: { id: "d1" } }, "Tasks", "https://www.notion.so/d1"),
    )
    expect(html).toContain('href="https://www.notion.so/d1"')
    expect(html).toContain(">Tasks</span>")
  })

  it("shows a link mention's title and links its URL", () => {
    const html = render(
      mention(
        { type: "link_mention", link_mention: { href: "https://github.com/a/b", title: "a/b" } },
        "https://github.com/a/b",
        "https://github.com/a/b",
      ),
    )
    expect(html).toContain('href="https://github.com/a/b"')
    expect(html).toContain(">a/b</span>")
  })

  it("falls back to the URL when a link mention has no title", () => {
    const html = render(
      mention({ type: "link_mention", link_mention: { href: "https://example.com/x" } }, ""),
    )
    expect(html).toContain('href="https://example.com/x"')
    expect(html).toContain(">https://example.com/x</span>")
  })

  it("links a link preview mention", () => {
    const html = render(
      mention({ type: "link_preview", link_preview: { url: "https://figma.com/f" } }, "https://figma.com/f"),
    )
    expect(html).toContain('href="https://figma.com/f"')
    expect(html).toContain(">https://figma.com/f</span>")
  })

  it("draws a custom emoji inline with pixel size", () => {
    const html = render(
      mention({ type: "custom_emoji", custom_emoji: { id: "e1", name: "bufo", url: "https://example.com/bufo.png" } }, ":bufo:"),
    )
    expect(html).toMatch(/^<img [^>]*src="https:\/\/example.com\/bufo.png"/)
    expect(html).toContain('alt=":bufo:"')
    expect(html).toContain('width="16"')
    expect(html).toContain('height="16"')
    expect(html).toContain("display:inline-block")
  })

  it("keeps the link on a linked custom emoji", () => {
    const item = mention({ type: "custom_emoji", custom_emoji: { id: "e1", name: "bufo", url: "https://example.com/bufo.png" } }, ":bufo:", "https://example.com/")
    expect(render(item)).toMatch(/^<a [^>]*href="https:\/\/example.com\/"[^>]*><img /)
  })

  it("shows a template mention's text", () => {
    const html = render(
      mention({ type: "template_mention", template_mention: { type: "template_mention_date", template_mention_date: "today" } }, "@Today"),
    )
    expect(html).toContain(">@Today</span>")
    expect(html).not.toContain("<a ")
  })

  it("shows an unknown mention type's text and link instead of dropping it", () => {
    const html = render(mention({ type: "agent", agent: { id: "a1" } }, "@Helper", "https://www.notion.so/agent"))
    expect(html).toContain('href="https://www.notion.so/agent"')
    expect(html).toContain(">@Helper</span>")
  })

  it("escapes mention text", () => {
    const html = render(mention({ type: "page", page: { id: "p1" } }, "<b>x</b>", "https://www.notion.so/p1"))
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;")
  })

  it("keeps user and date mentions as before", () => {
    expect(render(mention({ type: "user", user: { object: "user", id: "u1", name: "Alex" } }, "@Alex"))).toContain(">Alex</span>")
    expect(render(mention({ type: "date", date: { start: "2026-11-25", end: null } }, "Nov 25"))).toContain(">November 25, 2026<")
  })
})

describe("dates", () => {
  it("shows the day, the time and the zone as Notion holds them, whatever zone the server is in", () => {
    const before = process.env.TZ
    try {
      for (const zone of ["America/New_York", "UTC", "Pacific/Kiritimati"]) {
        process.env.TZ = zone
        expect(formatDate("2026-11-25")).toBe("November 25, 2026")
        expect(formatDate("2026-01-15T09:00:00.000+09:00")).toBe("January 15, 2026 9:00 AM (GMT+9)")
        expect(formatDate("2026-01-15T23:30:00.000-03:30")).toBe("January 15, 2026 11:30 PM (GMT-3:30)")
        expect(formatDate("2026-01-15T00:00:00.000Z")).toBe("January 15, 2026 12:00 AM (GMT)")
      }
    } finally {
      if (before === undefined) delete process.env.TZ
      else process.env.TZ = before
    }
  })

  it("shows both ends of a range", () => {
    const html = render(mention({ type: "date", date: { start: "2026-11-25", end: "2026-11-28" } }, ""))
    expect(html).toContain(">November 25, 2026 → November 28, 2026<")
  })

  it("shows only the time of an end on the same day", () => {
    expect(formatDate("2026-01-15T19:00:00.000+09:00", "2026-01-15T21:00:00.000+09:00")).toBe("January 15, 2026 7:00 PM → 9:00 PM (GMT+9)")
    expect(formatDate("2026-01-15T19:00:00.000+09:00", "2026-01-16T01:00:00.000+09:00")).toBe("January 15, 2026 7:00 PM (GMT+9) → January 16, 2026 1:00 AM (GMT+9)")
    expect(formatDate("2026-01-15T19:00:00.000+09:00", "2026-01-15")).toBe("January 15, 2026 7:00 PM (GMT+9) → January 15, 2026")
  })

  it("names the zone of a time that comes without an offset", () => {
    expect(formatDate("2026-09-15T09:00:00", null, "America/Los_Angeles")).toBe("September 15, 2026 9:00 AM (America/Los_Angeles)")
    expect(formatDate("2026-09-15", null, "America/Los_Angeles")).toBe("September 15, 2026")
  })

  it("shows a value it can't read as it is", () => {
    expect(formatDate("someday")).toBe("someday")
  })
})
