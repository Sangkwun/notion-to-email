import type { RichTextItemResponse } from "@notionhq/client/build/src/api-endpoints"
import { Color } from "../constants"
import { renderTextRichText } from "./text"
import { renderEquation } from "./equation"
import { renderMention } from "./mention"

export function renderRichText(
  richtext: RichTextItemResponse,
  blockColor: Color,
  startsLine = false,
): string {
  if (richtext.type === "mention") {
    return renderMention(richtext, blockColor)
  }
  if (richtext.type === "equation") {
    return renderEquation(richtext, blockColor)
  }
  return renderTextRichText(richtext, blockColor, startsLine)
}

/** Render an array of rich text items */
export function renderRichTexts(
  items: RichTextItemResponse[],
  blockColor: Color,
): string {
  return items
    .map((item, index) => renderRichText(item, blockColor, index === 0 || items[index - 1]!.plain_text.endsWith("\n")))
    .join("")
}

export { buildRichTextStyle } from "./style"
