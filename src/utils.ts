import type {
  PageObjectResponse,
  RichTextItemResponse,
} from "@notionhq/client/build/src/api-endpoints"
import type { StyleProps } from "./types/style"
import type { RenderContext } from "./types/internal"
import {
  Color,
  isBackgroundColor,
  ColorMap,
  CalloutBackgroundColorMap,
  DEFAULT_ASSET_BASE_URL,
} from "./constants"

/** Extract page title as RichTextItemResponse array */
export function getTitleFromPage(page: PageObjectResponse): RichTextItemResponse[] {
  if (!page.properties) return []
  for (const key of Object.keys(page.properties)) {
    const prop = page.properties[key]
    if (prop && "type" in prop && prop.type === "title" && "title" in prop) {
      return (prop.title as RichTextItemResponse[]) ?? []
    }
  }
  return []
}

/** Extract page title as plain text string */
export function getPageTitle(page: PageObjectResponse): string {
  return getTitleFromPage(page).map((rt) => rt.plain_text).join("") || "Untitled"
}

/**
 * PNG copy of a native Notion icon ({ name, color }).
 * Uses the file names of Notion's icon CDN (https://www.notion.so/icons/<name>_<color>.svg).
 */
export function notionIconUrl(
  assetBaseUrl: string,
  icon: { name: string; color?: string | null },
): string {
  return `${assetBaseUrl}/icons/${encodeURIComponent(icon.name)}_${encodeURIComponent(icon.color || "gray")}.png`
}

/** Extract page icon as emoji string or URL */
export function extractPageIcon(page: PageObjectResponse): string | null {
  const icon = page.icon
  if (!icon) return null
  if (icon.type === "emoji") return icon.emoji
  if (icon.type === "external") return icon.external.url
  if (icon.type === "file") return icon.file.url
  if (icon.type === "icon") return notionIconUrl(DEFAULT_ASSET_BASE_URL, icon.icon)
  if (icon.type === "custom_emoji") return icon.custom_emoji.url ?? null
  return null
}

/** Apply a block color to a style object. The default color leaves it as it is. */
export function applyColorStyle(s: StyleProps, color: Color): void {
  if (color === Color.Default) return
  if (isBackgroundColor(color)) {
    s.background = CalloutBackgroundColorMap[color]
  } else {
    s.color = ColorMap[color]
  }
}

/** An address as a page writes it ("/icon.png", "//cdn/icon.png") made whole, or undefined when it can't be read */
export function resolveUrl(address: string | undefined, base: string): string | undefined {
  if (!address) return undefined
  for (const from of [undefined, base]) {
    try {
      return new URL(address, from).href
    } catch {
      // Not a whole address, or a base that is none
    }
  }
  return undefined
}

/** Color of the text in a block of this color: a background color leaves the text as it is */
export function blockTextColor(color: Color): Color {
  return isBackgroundColor(color) ? Color.Default : color
}

/** Address of a page or database that readers can open: the published one when there is one */
export function pageUrl(page: { id: string; url: string; public_url: string | null }): string {
  // The API answers with the ID alone when the connection sees only a part of it
  return page.public_url || page.url || notionUrl(page.id)
}

/** Address of a page or database that only its ID is known of */
export function notionUrl(id: string): string {
  return `https://www.notion.so/${id.replaceAll("-", "")}`
}

/** Check if a rich text item has annotations */
export function hasAnnotations(
  richtext: Record<string, unknown>,
): richtext is Record<string, unknown> & { annotations: import("@notionhq/client/build/src/api-endpoints").RichTextItemResponse["annotations"] } {
  return "annotations" in richtext
}

/** Fetched children of a block (extraData[id] of type page_children), or undefined */
export function pageChildren(ctx: RenderContext, id: string) {
  const info = ctx.extraData[id]
  return info?.type === "page_children" ? info.info.results : undefined
}
