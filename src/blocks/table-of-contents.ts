import type {
  TableOfContentsBlockObjectResponse,
  BlockObjectResponse,
  RichTextItemResponse,
} from "@notionhq/client/build/src/api-endpoints"
import { el, text } from "../html"
import { Color, ColorMap } from "../constants"
import { applyColorStyle } from "../utils"
import type { RenderContext, PageChildrenExtraInfo } from "../types/internal"
import type { StyleProps } from "../types/style"

const TOC_ITEM_STYLE: StyleProps = {
  fontSize: "0.875em",
  lineHeight: 1.3,
  padding: "0.125em 0",
  margin: 0,
}

function getIndentStyle(level: 1 | 2 | 3 | 4): StyleProps {
  if (level === 1) return {}
  if (level === 2) return { paddingLeft: "1.5em" }
  if (level === 3) return { paddingLeft: "3em" }
  return { paddingLeft: "4.5em" }
}

interface HeadingInfo {
  id: string
  level: 1 | 2 | 3 | 4
  text: string
}

function extractHeadings(
  blocks: BlockObjectResponse[],
  extraData: RenderContext["extraData"],
): HeadingInfo[] {
  const headings: HeadingInfo[] = []
  for (const block of blocks) {
    let richText: RichTextItemResponse[] | undefined
    if (block.type === "heading_1") richText = block.heading_1.rich_text
    else if (block.type === "heading_2") richText = block.heading_2.rich_text
    else if (block.type === "heading_3") richText = block.heading_3.rich_text
    else if (block.type === "heading_4") richText = block.heading_4.rich_text
    if (richText) {
      headings.push({
        id: block.id,
        level: Number(block.type.slice(-1)) as HeadingInfo["level"],
        text: richText.map((rt) => rt.plain_text).join(""),
      })
    }
    if (block.has_children && extraData[block.id]) {
      const childrenInfo = extraData[block.id] as PageChildrenExtraInfo
      if (childrenInfo.info?.results) {
        headings.push(
          ...extractHeadings(childrenInfo.info.results as BlockObjectResponse[], extraData),
        )
      }
    }
  }
  return headings
}

export function renderTableOfContents(
  block: TableOfContentsBlockObjectResponse,
  ctx: RenderContext,
): string {
  const pageBlocks = ctx.extraData["page_root_blocks"] as PageChildrenExtraInfo | undefined
  const headings = pageBlocks?.info?.results
    ? extractHeadings(pageBlocks.info.results as BlockObjectResponse[], ctx.extraData)
    : []

  const style: StyleProps = { margin: "0.25em 0", width: "100%", color: ColorMap.default }
  applyColorStyle(style, (block.table_of_contents.color as Color) || Color.Default)

  const items =
    headings.length > 0
      ? headings
          .map((h) =>
            el(
              "p",
              {
                style: {
                  ...TOC_ITEM_STYLE,
                  ...getIndentStyle(h.level),
                  color: "inherit",
                },
              },
              text(h.text),
            ),
          )
          .join("")
      : el(
          "p",
          {
            style: {
              ...TOC_ITEM_STYLE,
              color: "rgba(55, 53, 47, 0.4)",
              fontStyle: "italic",
            },
          },
          text("No headings found"),
        )

  return el(
    "div",
    { style },
    items,
  )
}
