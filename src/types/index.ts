/**
 * Public API types for notion-to-email
 */
import type { PageObjectResponse } from "@notionhq/client/build/src/api-endpoints"

export type { StyleProps } from "./style"

/** Options for renderFromNotion */
export interface RenderFromNotionOptions {
  /** Notion page ID */
  pageId: string
  /** Notion integration token */
  token: string
  /** Render options */
  options?: RenderOptions
}

/** Render options */
export interface RenderOptions {
  /**
   * Custom image URL resolver.
   * Public pages have a default implementation using Notion's public image API.
   * Override for private pages or custom CDN.
   */
  resolveImageUrl?: (url: string, context: ImageContext) => string

  /** Page header options */
  header?: {
    /** Show "View on Notion" button (default: true) */
    showNotionButton?: boolean
    /** Custom label for the button */
    notionButtonLabel?: string
  }

  /** Footer HTML string, or false to disable */
  footer?: string | false

  /**
   * Language of the email (`<html lang>`). By default it is read from the page text:
   * "ko" for Korean, "ja" for Japanese, none otherwise. Pass false to leave it out.
   */
  lang?: string | false

  /**
   * Text inboxes show next to the subject. By default the first line of the page body.
   * Pass false to leave it out.
   */
  preheader?: string | false

  /** How to handle unsupported block types */
  onUnsupportedBlock?: "hide" | "placeholder" | ((blockType: string) => string)

  /** Custom labels (default: English) */
  labels?: {
    viewOnNotion?: string
    unsupportedBlock?: string
    /** Heading of the AI summary in a meeting notes block (default: "Summary") */
    meetingSummary?: string
    /** Heading of the notes in a meeting notes block (default: "Notes") */
    meetingNotes?: string
  }
}

/** Context passed to resolveImageUrl callback */
export interface ImageContext {
  blockId: string
  blockType: string
  pageId: string
  isPublicPage: boolean
  usage: "image" | "cover" | "icon" | "file"
}

/** Result from renderFromNotion */
export interface RenderResult {
  /** Full HTML email document */
  html: string
  /** Page title */
  title: string
  /** Page icon (emoji or URL) */
  icon: string | null
  /** Notion page URL */
  url: string
  /** Whether the page is publicly shared */
  isPublicPage: boolean
}

/** Bookmark metadata (subset of OG data) */
export interface BookmarkOgData {
  ogTitle?: string
  ogDescription?: string
  ogImage?: Array<{ url: string; width?: string; height?: string }>
  favicon?: string
  ogUrl?: string
  requestUrl?: string
}

/** Page icon types */
export interface EmojiIcon {
  type: "emoji"
  emoji: string
}

export interface ExternalIcon {
  type: "external"
  external: { url: string }
}

export interface FileIcon {
  type: "file"
  file: { url: string; expiry_time: string }
}

export interface CustomEmojiIcon {
  type: "custom_emoji"
  custom_emoji: { id: string; name?: string; url?: string }
}

/** Native Notion icon. Color defaults to gray. */
export interface NotionIcon {
  type: "icon"
  icon: { name: string; color?: string }
}

export type Icon = EmojiIcon | ExternalIcon | FileIcon | CustomEmojiIcon | NotionIcon | null
export type Cover = ExternalIcon | FileIcon | null
