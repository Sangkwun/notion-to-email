import type {
  MentionRichTextItemResponse,
  RichTextItemResponseCommon,
} from "@notionhq/client/build/src/api-endpoints"
import { el, img, text, frag } from "../html"
import { Color, TEXT_STYLES } from "../constants"
import { buildRichTextStyle } from "./style"
import { hasAnnotations } from "../utils"
import { defaultAnnotations, inlineLink, strikeUnderlined } from "./shared"

type MentionItem = RichTextItemResponseCommon & MentionRichTextItemResponse

function renderMentionUser(
  richtext: MentionRichTextItemResponse,
  blockColor: Color,
): string {
  if (richtext.mention.type !== "user") return ""
  const annotations = hasAnnotations(richtext)
    ? richtext.annotations
    : defaultAnnotations
  const userName =
    richtext.mention.user && "name" in richtext.mention.user
      ? richtext.mention.user.name
      : "User"

  return frag(
    el(
      "span",
      {
        style: {
          ...buildRichTextStyle(annotations, blockColor),
          opacity: 0.65,
        },
      },
      text("@"),
    ),
    el(
      "span",
      { style: buildRichTextStyle(annotations, blockColor) },
      strikeUnderlined(annotations, text(userName ?? "User")),
    ),
  )
}

/**
 * A Notion date as written there: "2026-11-25" → "November 25, 2026", with a time
 * "2026-01-15T09:00:00.000+09:00" → "January 15, 2026 9:00 AM (GMT+9)". The server's time zone has no part in it.
 * An end on the same day is only its time: "January 15, 2026 9:00 AM → 10:00 AM (GMT+9)".
 */
export function formatDate(start: string, end?: string | null, timeZone?: string | null): string {
  const from = readDate(start, timeZone)
  const to = end ? readDate(end, timeZone) : undefined
  if (!to) return withZone(from)
  if (from.clock && to.clock && from.day === to.day && from.zone === to.zone) {
    return `${from.day} ${from.clock} → ${to.clock}${from.zone}`
  }
  return `${withZone(from)} → ${withZone(to)}`
}

const withZone = ({ day, clock, zone }: ReturnType<typeof readDate>) => (clock ? `${day} ${clock}${zone}` : day)

/** A time comes with its offset from UTC, or without one next to the name of its zone */
function readDate(value: string, timeZone?: string | null): { day: string; clock: string; zone: string } {
  const [, day, time, zone] = value.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2})[\d:.]*(Z|[+-]\d{2}:?\d{2})?)?/) ?? []
  if (!day) return { day: value, clock: "", zone: "" }
  const wallClock = new Date(`${day}T${time ?? "00:00"}:00Z`)
  return {
    day: wallClock.toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }),
    clock: time
      ? wallClock.toLocaleTimeString("en-US", { timeZone: "UTC", hour: "numeric", minute: "2-digit" }).replace(/\s/g, " ")
      : "",
    zone: zone ? ` (${formatZone(zone)})` : timeZone ? ` (${timeZone})` : "",
  }
}

/** "+09:00" → "GMT+9", "-03:30" → "GMT-3:30" */
function formatZone(zone: string): string {
  const [, sign, hours, minutes] = zone.match(/^([+-])(\d{2}):?(\d{2})$/) ?? []
  if (!sign || (hours === "00" && minutes === "00")) return "GMT"
  return `GMT${sign}${Number(hours)}${minutes === "00" ? "" : `:${minutes}`}`
}

function renderMentionDate(
  richtext: MentionRichTextItemResponse,
  blockColor: Color,
): string {
  if (richtext.mention.type !== "date") return ""
  const { start, end, time_zone } = richtext.mention.date
  const annotations = hasAnnotations(richtext)
    ? richtext.annotations
    : defaultAnnotations

  return frag(
    el(
      "span",
      {
        style: {
          ...TEXT_STYLES.DEFAULT,
          opacity: "0.65",
        },
      },
      text("@"),
    ),
    el(
      "span",
      { style: buildRichTextStyle(annotations, blockColor) },
      strikeUnderlined(annotations, text(formatDate(start, end, time_zone))),
    ),
  )
}

function renderCustomEmoji(
  richtext: MentionItem,
  blockColor: Color,
): string {
  if (richtext.mention.type !== "custom_emoji") return ""
  const { name, url } = richtext.mention.custom_emoji
  if (!url) return renderMentionText(richtext.plain_text, richtext.href, richtext, blockColor)
  const emoji = img({
    src: url,
    alt: name ? `:${name}:` : richtext.plain_text,
    width: 16,
    height: 16,
    style: {
      display: "inline-block",
      width: "1em",
      height: "1em",
      verticalAlign: "-0.125em",
    },
  })
  return richtext.href ? inlineLink(richtext.href, emoji) : emoji
}

/** Render a mention as its text, linked when it has a target */
function renderMentionText(
  label: string,
  href: string | null | undefined,
  richtext: MentionItem,
  blockColor: Color,
): string {
  const annotations = hasAnnotations(richtext)
    ? richtext.annotations
    : defaultAnnotations
  const span = el("span", { style: buildRichTextStyle(annotations, blockColor) }, strikeUnderlined(annotations, text(label)))
  return href ? inlineLink(href, span) : span
}

export function renderMention(
  richtext: MentionItem,
  blockColor: Color,
): string {
  const mention = richtext.mention
  switch (mention.type) {
    case "user":
      return renderMentionUser(richtext, blockColor)
    case "date":
      return renderMentionDate(richtext, blockColor)
    case "custom_emoji":
      return renderCustomEmoji(richtext, blockColor)
    case "page":
    case "database":
      return renderMentionText(richtext.plain_text || "Untitled", richtext.href, richtext, blockColor)
    case "link_mention":
      return renderMentionText(
        mention.link_mention.title || richtext.plain_text || mention.link_mention.href,
        mention.link_mention.href,
        richtext,
        blockColor,
      )
    case "link_preview":
      return renderMentionText(
        richtext.plain_text || mention.link_preview.url,
        mention.link_preview.url,
        richtext,
        blockColor,
      )
    case "template_mention":
      return renderMentionText(richtext.plain_text, null, richtext, blockColor)
    default:
      // Mention types newer than this renderer still carry their visible text
      return renderMentionText(richtext.plain_text ?? "", richtext.href, richtext, blockColor)
  }
}
