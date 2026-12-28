import { a, column, img } from "../html"
import { ColorMap, DEFAULT_ASSET_BASE_URL } from "../constants"
import type { RenderContext } from "../types/internal"

/** Where a toggle's triangle and plain label lead: its place on the Notion page */
export function toggleLink(blockId: string, page: RenderContext["page"]): string {
  return page.public_url || `${page.url}?pvs=4#${blockId.replaceAll("-", "")}`
}

/** The triangle's cell. It points down when the contents are drawn below, as in Notion; an email can't fold. */
export function renderToggleIconCell(link: string, open: boolean, assetBaseUrl = DEFAULT_ASSET_BASE_URL): string {
  return column(
    {
      style: {
        verticalAlign: "top",
        width: "1.25em",
        height: "1.5em",
        textAlign: "center",
        padding: "0.1875em 0.125em",
      },
    },
    a(
      { href: link, style: { textDecoration: "none", color: ColorMap.default } },
      img({
        width: 11,
        height: 11,
        style: { padding: "0.5em 0.375em", width: "0.6875em", height: "0.6875em" },
        src: `${assetBaseUrl}/images/${open ? "triangle-down" : "triangle"}.png`,
      }),
    ),
  )
}
