import type { ToggleBlockObjectResponse } from "@notionhq/client/build/src/api-endpoints"
import { section, row, column, a } from "../html"
import { Color, isBackgroundColor, ColorMap, CalloutBackgroundColorMap } from "../constants"
import { renderRichTexts } from "../richtext"
import { renderToggleIconCell, toggleLink } from "./toggle-icon"
import type { RenderContext } from "../types/internal"
import type { StyleProps } from "../types/style"

function buildToggleBlockStyle(color: Color): StyleProps {
  const s: StyleProps = {
    margin: "1px 0",
    width: "100%",
    paddingLeft: "0.125em",
    maxWidth: "100%",
  }
  if (color !== "default") {
    if (isBackgroundColor(color as Color)) {
      s.background = CalloutBackgroundColorMap[color]
    } else {
      s.color = ColorMap[color as Color]
    }
  }
  return s
}

export function renderToggle(
  block: ToggleBlockObjectResponse,
  ctx: RenderContext,
  renderChildren: (blockId: string, ctx: RenderContext, opts?: { firstNestedList?: boolean; firstNoMarginTop?: boolean }) => string,
): string {
  const link = toggleLink(block.id, ctx.page)

  // Empty when the toggle is, when its contents weren't fetched, or when none of its blocks draws anything
  const contents = block.has_children ? renderChildren(block.id, ctx) : ""

  // A label that holds its own links (text links, page mentions) can't sit inside the toggle's link:
  // nested <a> is invalid and browsers close the outer link early. The triangle still links to Notion.
  const label = renderRichTexts(block.toggle.rich_text, Color.Default)
  const contentCell = column(
    { style: { width: "100%" } },
    label.includes("<a ")
      ? label
      : a({ href: link, style: { textDecoration: "none", color: ColorMap.default } }, label),
  )

  return section(
    { style: buildToggleBlockStyle(block[block.type].color as Color) },
    row({}, renderToggleIconCell(link, contents !== "", ctx.assetBaseUrl), contentCell),
    contents && row({}, column({ colSpan: 2, style: { paddingLeft: "1.5em" } }, contents)),
  )
}
