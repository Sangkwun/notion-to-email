import type { BookmarkBlockObjectResponse } from "@notionhq/client/build/src/api-endpoints"
import { el, section, row, column, a, img, text } from "../html"
import { ColorMap } from "../constants"
import { resolveUrl } from "../utils"
import { renderCaption } from "./caption"
import type { RenderContext, BookmarkExtraInfo } from "../types/internal"

export function renderBookmark(
  block: BookmarkBlockObjectResponse,
  ctx: RenderContext,
): string {
  const href = block.bookmark.url
  // Empty placeholder (no address given in Notion)
  if (!href) return ""
  const ogObject = (ctx.extraData[block.id] as BookmarkExtraInfo | undefined)?.info
  // Pre-fetched data may hold the address as the page wrote it ("/favicon.ico")
  const base = ogObject?.requestUrl ?? href
  const favicon = resolveUrl(ogObject?.favicon, base)
  // Links sit inside the cells: Windows Outlook ignores an <a> wrapped around a table
  const linkStyle = { display: "block", color: ColorMap.default, textDecoration: "none" }
  const image = ogObject?.ogImage?.find(
    (img: { url: string; type?: string }) => !img.type || img.type !== "svg",
  )

  const titleEl = el(
    "p",
    {
      style: {
        margin: "0px",
        fontSize: "0.875em",
        lineHeight: "1.25em",
        color: "rgb(55, 53, 47)",
        textOverflow: "ellipsis",
        maxHeight: "1.25em",
        overflow: "hidden",
        marginBottom: "0.125em",
      },
    },
    text(ogObject?.ogTitle ?? ""),
  )

  const descEl = el(
    "p",
    {
      style: {
        margin: "0px",
        fontSize: "0.75em",
        lineHeight: "1em",
        maxHeight: "3em",
        color: "rgba(55, 53, 47, 0.6)",
        height: "3em",
        wordBreak: "break-all",
        textOverflow: "ellipsis",
        overflow: "hidden",
      },
    },
    text(ogObject?.ogDescription ?? ""),
  )

  const urlEl = el(
    "p",
    {
      style: {
        margin: "0.5em 0 0",
        lineHeight: "1.125em",
        maxHeight: "1.125em",
        color: "rgb(55, 53, 47)",
        overflow: "hidden",
      },
    },
    favicon && !favicon.includes(".svg")
      ? img({
          width: 16,
          height: 16,
          style: { width: "1em", height: "1em", verticalAlign: "middle", marginRight: "0.375em" },
          src: favicon,
        })
      : null,
    el("span", { style: { fontSize: "0.75em", verticalAlign: "middle" } }, text(href)),
  )

  const textColumn = column(
    {
      style: {
        width: image ? "60%" : "100%",
        maxHeight: "6.625em",
        padding: "0.75em 0.875em 0.875em",
        verticalAlign: "top",
      },
    },
    a({ href, style: linkStyle }, titleEl, descEl, urlEl),
  )

  const imageColumn = image
    ? column(
        { style: { width: "40%" } },
        a(
          { href, style: linkStyle },
          img({
            // For Outlook on Windows, which has no CSS size: 40% of the 600px email, and 6.625em
            width: 240,
            height: 106,
            style: {
              display: "block",
              width: "100%",
              height: "6.625em",
              objectFit: "cover",
              objectPosition: "center",
              borderRadius: "0 0.625em 0.625em 0",
            },
            src: resolveUrl(image.url, base) ?? image.url,
          }),
        ),
      )
    : ""

  return el(
    "div",
    { style: { margin: "0.25em 0" } },
    section(
      {
        style: {
          border: "1px solid rgba(55, 53, 47, 0.16)",
          borderRadius: "0.625em",
          overflow: "hidden",
          width: "100%",
          maxHeight: "6.625em",
        },
      },
      row({}, textColumn, imageColumn),
    ),
    renderCaption(block.bookmark.caption),
  )
}
