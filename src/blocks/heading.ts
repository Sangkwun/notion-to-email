import type {
  Heading1BlockObjectResponse,
  Heading2BlockObjectResponse,
  Heading3BlockObjectResponse,
  Heading4BlockObjectResponse,
} from "@notionhq/client/build/src/api-endpoints"
import { el, section, row, column } from "../html"
import { Color, ColorMap, TEXT_STYLES, FONT_FAMILY } from "../constants"
import { renderRichTexts } from "../richtext"
import { applyColorStyle, blockTextColor } from "../utils"
import { notionBlockUrl } from "./link-card"
import { renderToggleIconCell } from "./toggle-icon"
import type { RenderContext } from "../types/internal"
import type { StyleProps } from "../types/style"

type HeadingType = "heading_1" | "heading_2" | "heading_3" | "heading_4"

const headingStyle: Record<HeadingType, StyleProps> = {
  heading_1: { marginLeft: "0", marginTop: "2em", marginBottom: "0.5em", lineHeight: "1em", maxWidth: "100%" },
  heading_2: { marginLeft: "0", marginTop: "1.4em", marginBottom: "1px", lineHeight: "1em", maxWidth: "100%" },
  heading_3: { marginLeft: "0", marginTop: "1em", marginBottom: "1px", lineHeight: "1em", maxWidth: "100%" },
  heading_4: { marginLeft: "0", marginTop: "0.75em", marginBottom: "1px", lineHeight: "1em", maxWidth: "100%" },
}

// The page title is the <h1>, so Notion's heading levels start at <h2>.
const headingTag: Record<HeadingType, string> = {
  heading_1: "h2",
  heading_2: "h3",
  heading_3: "h4",
  heading_4: "h5",
}

const headingTextStyle: Record<HeadingType, StyleProps> = {
  heading_1: TEXT_STYLES.H1!,
  heading_2: TEXT_STYLES.H2!,
  heading_3: TEXT_STYLES.H3!,
  heading_4: TEXT_STYLES.H4!,
}

function buildTextStyle(blockType: HeadingType, color: Color): StyleProps {
  // Color and font are set even when default: Outlook on Windows gives headings its own.
  const s: StyleProps = {
    ...headingTextStyle[blockType],
    color: ColorMap.default,
    fontFamily: FONT_FAMILY,
    margin: "0",
    padding: blockType === "heading_1" ? "0.1875em 0.125em 0em" : "0.1875em 0.125em",
  }
  applyColorStyle(s, color)
  return s
}

type HeadingBlock =
  | Heading1BlockObjectResponse
  | Heading2BlockObjectResponse
  | Heading3BlockObjectResponse
  | Heading4BlockObjectResponse

export function renderHeading(
  block: HeadingBlock,
  ctx: RenderContext,
  renderChildren: (blockId: string, ctx: RenderContext) => string,
  noMarginTop?: boolean,
): string {
  const headingType = block.type
  let content: Heading1BlockObjectResponse["heading_1"]
  if (block.type === "heading_1") content = block.heading_1
  else if (block.type === "heading_2") content = block.heading_2
  else if (block.type === "heading_3") content = block.heading_3
  else content = block.heading_4

  const color = content.color as Color
  const textColor = blockTextColor(color)
  const headingContent = el(
    headingTag[headingType],
    { style: buildTextStyle(headingType, color) },
    renderRichTexts(content.rich_text, textColor),
  )

  const containerStyle: StyleProps = {
    ...headingStyle[headingType],
    ...(noMarginTop ? { marginTop: "0" } : {}),
  }

  if (content.is_toggleable) {
    // Empty when the toggle is, when its contents weren't fetched, or when none of its blocks draws anything
    const contents = block.has_children ? renderChildren(block.id, ctx) : ""
    const title = section(
      { style: containerStyle },
      row(
        {},
        renderToggleIconCell(notionBlockUrl(ctx, block.id), contents !== "", ctx.assetBaseUrl),
        column({ style: { width: "100%" } }, headingContent),
      ),
    )
    if (!contents) return title
    // Apart from the title's table: its line height is the heading's
    return title + section({}, row({}, column({ style: { paddingLeft: "1.625em" } }, contents)))
  }

  return el("div", { style: containerStyle }, headingContent)
}
