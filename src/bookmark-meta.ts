import type { BookmarkOgData } from "./types/index"
import { resolveUrl } from "./utils"

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00A0",
  hellip: "…", mdash: "—", ndash: "–", middot: "·", bull: "•",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»",
  copy: "©", reg: "®", trade: "™",
}

/** Decode the character references of HTML text ("Tom &amp; Jerry" → "Tom & Jerry"). Unknown ones stay as written. */
export function decodeEntities(value: string): string {
  return value.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]+));/gi, (match, hex, decimal, name) => {
    if (name) return NAMED_ENTITIES[name] ?? match
    const code = hex ? parseInt(hex, 16) : parseInt(decimal, 10)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
  })
}

// A page with broken HTML must not hold up the process: a tag that never closes would be searched to the end of the
// page, once for each such tag.
const MAX_TAGS = 500
const MAX_TAG_LENGTH = 10_000

/** Every <name …> tag of the page as its attributes, with lowercase names */
function tags(html: string, name: string): Record<string, string>[] {
  const found: Record<string, string>[] = []
  const starts = new RegExp(`<${name}\\b`, "gi")
  for (let i = 0; i < MAX_TAGS; i++) {
    const start = starts.exec(html)
    if (!start) break
    const tag = html.slice(start.index, start.index + MAX_TAG_LENGTH).match(/^<(?:"[^"]*"|'[^']*'|[^'">])*>/)?.[0]
    if (!tag) continue
    const attrs: Record<string, string> = {}
    for (const m of tag.matchAll(/(?<![\w:-])([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
      attrs[m[1]!.toLowerCase()] ??= decodeEntities(m[2] ?? m[3] ?? m[4] ?? "").trim()
    }
    found.push(attrs)
  }
  return found
}

function titleOf(html: string): string | undefined {
  const start = html.search(/<title\b/i)
  if (start < 0) return undefined
  return html.slice(start, start + MAX_TAG_LENGTH).match(/^<title[^>]*>([^<]*)<\/title>/i)?.[1]
}

/** Title, description, image and icon of a web page, from its HTML. Relative addresses are resolved against `url`. */
export function parseBookmarkMeta(html: string, url: string): BookmarkOgData {
  const metas = tags(html, "meta")
  const og = (property: string) =>
    metas.find((m) => (m.property ?? m.name)?.toLowerCase() === property && m.content)?.content
  const icon = tags(html, "link").find((l) => l.rel?.toLowerCase().split(/\s+/).includes("icon") && l.href)?.href
  const title = titleOf(html)

  const image = resolveUrl(og("og:image"), url)

  return {
    ogTitle: og("og:title") || (title && decodeEntities(title).trim()) || url,
    ogDescription: og("og:description") ?? "",
    ogImage: image ? [{ url: image }] : undefined,
    favicon: resolveUrl(icon, url),
    requestUrl: url,
  }
}

/** The body as text in the encoding that the server or the page itself names (UTF-8 when neither does) */
async function readHtml(response: Response): Promise<string> {
  const bytes = new Uint8Array(await response.arrayBuffer())
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 2048))
  const charset =
    response.headers.get("content-type")?.match(/charset=["']?([\w-]+)/i)?.[1] ??
    head.match(/<meta[^>]*charset\s*=\s*["']?([\w-]+)/i)?.[1] ??
    "utf-8"
  try {
    return new TextDecoder(charset).decode(bytes)
  } catch {
    return new TextDecoder().decode(bytes)
  }
}

/** What a bookmark card shows about its page. Falls back to the address when the page can't be read. */
export async function fetchBookmarkMeta(url: string): Promise<BookmarkOgData> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "notion-to-email/1.0" },
      signal: AbortSignal.timeout(5000),
    })
    // An error page would give the card a title like "Just a moment..."
    if (response.ok) return { ...parseBookmarkMeta(await readHtml(response), response.url || url), requestUrl: url }
  } catch {
    // An address that can't be read, a server that doesn't answer
  }
  return { ogTitle: url, requestUrl: url }
}
