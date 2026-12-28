import type { TextRichTextItemResponse } from "@notionhq/client/build/src/api-endpoints"
import { el, text, br, frag } from "../html"
import { Color } from "../constants"
import { buildRichTextStyle } from "./style"
import { hasAnnotations } from "../utils"
import { defaultAnnotations, inlineLink, strikeUnderlined } from "./shared"

/**
 * Keeps runs of spaces and the space that indents a line, which HTML would drop. A single space elsewhere stays a
 * normal one, also next to formatted text: a line must be able to break there.
 */
function preserveWhitespace(t: string, startsLine: boolean): string {
  const kept = t.replace(/ {2,}/g, (run) => "\u00A0".repeat(run.length - 1) + " ")
  return startsLine ? kept.replace(/^ /, "\u00A0") : kept
}

function renderTextWithLineBreaks(content: string, startsLine: boolean): string {
  const lines = content.split("\n")
  return lines
    .map((line, index) =>
      frag(
        text(preserveWhitespace(line, startsLine || index > 0)),
        index < lines.length - 1 ? br() : null,
      ),
    )
    .join("")
}

export function renderTextRichText(
  richtext: TextRichTextItemResponse,
  blockColor: Color,
  startsLine: boolean,
): string {
  const annotations = hasAnnotations(richtext)
    ? richtext.annotations
    : defaultAnnotations
  const href: string | null =
    "href" in richtext && typeof richtext.href === "string"
      ? richtext.href
      : null
  const content = richtext.text.content
  const s = buildRichTextStyle(annotations, blockColor)

  const span = el("span", { style: s }, strikeUnderlined(annotations, renderTextWithLineBreaks(content, startsLine)))
  return href ? inlineLink(href, span) : span
}
