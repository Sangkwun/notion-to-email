import type { RichTextItemResponse } from "@notionhq/client/build/src/api-endpoints"
import { a, el } from "../html"

export const defaultAnnotations: RichTextItemResponse["annotations"] = {
  bold: false,
  italic: false,
  strikethrough: false,
  underline: false,
  code: false,
  color: "default",
}

/** Text that is underlined and struck through: the style draws the underline, <s> the other line */
export function strikeUnderlined(annotations: RichTextItemResponse["annotations"], content: string): string {
  return annotations.underline && annotations.strikethrough ? el("s", {}, content) : content
}

/** Wrap inline content in a link styled like Notion's inline links */
export function inlineLink(href: string, content: string): string {
  return a(
    {
      href,
      style: {
        borderBottom: "0.5px solid rgba(55,53,47,.4)",
        color: "inherit",
        opacity: 0.7,
      },
    },
    content,
  )
}
