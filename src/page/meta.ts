import type { ListBlockChildrenResponse } from "@notionhq/client/build/src/api-endpoints"

type Block = ListBlockChildrenResponse["results"][number]

const PREHEADER_MAX = 140

/** Plain text of a block's own rich text (paragraph, heading, list item, quote, callout, to-do, toggle, …) */
function blockText(block: Block): string {
  if (!("type" in block)) return ""
  const payload = (block as unknown as Record<string, { rich_text?: { plain_text: string }[] }>)[block.type]
  return payload?.rich_text?.map((rt) => rt.plain_text).join("") ?? ""
}

/**
 * The language of the page text, for <html lang>. Only Korean and Japanese are told
 * apart from script alone; Latin text could be any of many languages, so it gets none.
 */
export function detectLang(text: string): "ko" | "ja" | undefined {
  const count = (re: RegExp) => text.match(re)?.length ?? 0
  const hangul = count(/\p{Script=Hangul}/gu)
  const kana = count(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu)
  const han = count(/\p{Script=Han}/gu)
  const latin = count(/\p{Script=Latin}/gu)
  // A Hangul syllable or a kana or kanji carries about as much as three Latin letters.
  if (hangul > kana && hangul * 3 >= latin) return "ko"
  if (kana > 0 && (kana + han) * 3 >= latin) return "ja"
  return undefined
}

export function pageLang(title: string, blocks: Block[]): "ko" | "ja" | undefined {
  return detectLang([title, ...blocks.map(blockText)].join(" "))
}

/** First line of body text, shown by inboxes next to the subject */
export function preheaderText(blocks: Block[]): string {
  for (const block of blocks) {
    const text = blockText(block).replace(/\s+/g, " ").trim()
    if (!text) continue
    // Count code points so an emoji isn't cut in half
    const chars = Array.from(text)
    return chars.length > PREHEADER_MAX ? `${chars.slice(0, PREHEADER_MAX - 1).join("")}…` : text
  }
  return ""
}
