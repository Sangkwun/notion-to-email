import type {
  PageObjectResponse,
  ListBlockChildrenResponse,
} from "@notionhq/client/build/src/api-endpoints"
import { el, a, img, text } from "../html"
import { FONT_FAMILY, DEFAULT_COLOR, ColorMap } from "../constants"
import { renderCoverWithIcon } from "./cover"
import { renderPageTitle } from "./title"
import { renderChildrenResults } from "../blocks/children"
import { getTitleFromPage, pageUrl } from "../utils"
import { pageLang, preheaderText } from "./meta"
import type { RenderContext } from "../types/internal"
import type { RenderOptions } from "../types/index"

export function renderPage(
  page: PageObjectResponse,
  children: ListBlockChildrenResponse,
  ctx: RenderContext,
  options?: RenderOptions,
): string {
  const { cover, icon } = page
  const title = getTitleFromPage(page)
  const titleText = title.map((rt) => rt.plain_text).join("") || "Untitled"
  const lang = options?.lang === false ? undefined : (options?.lang ?? pageLang(titleText, children.results))
  const preheader = options?.preheader === false ? "" : (options?.preheader ?? preheaderText(children.results))

  const showNotionButton = options?.header?.showNotionButton !== false
  const notionButtonLabel = options?.header?.notionButtonLabel ?? options?.labels?.viewOnNotion ?? "View on Notion"
  const footer = options?.footer

  const coverHtml = renderCoverWithIcon(cover, icon, ctx)
  const titleHtml = renderPageTitle(title)

  const notionButtonHtml = showNotionButton
    ? a(
        {
          href: pageUrl(page),
          style: {
            fontSize: "16px",
            color: "#1F6017",
            borderRadius: "0.25em",
            marginTop: "0.5em",
            display: "inline-block",
            textDecoration: "none",
          },
        },
        img({
          width: 19,
          height: 19,
          style: {
            width: "1.2em",
            height: "1.2em",
            opacity: 0.6,
            display: "inline-block",
            verticalAlign: "middle",
            paddingRight: "0.3em",
          },
          src: `${ctx.assetBaseUrl}/images/notion-logo.png`,
        }),
        el(
          "span",
          {
            style: {
              fontSize: "0.8em",
              lineHeight: "1.2em",
              color: ColorMap.gray,
              fontWeight: "normal",
              verticalAlign: "middle",
            },
          },
          text(notionButtonLabel),
        ),
      )
    : ""

  const hrHtml = el("hr", {
    style: { width: "100%", border: "none", borderTop: "1px solid #eaeaea", marginTop: "1.5em" },
  })

  const contentHtml = renderChildrenResults(children.results, ctx)

  const footerHtml =
    footer === false
      ? ""
      : footer
        ? el("div", { style: { padding: "24px 0" } }, footer)
        : ""

  const bodyContent = el(
    "div",
    {
      style: {
        margin: "0 auto",
        width: "100%",
        maxWidth: "37.5em",
      },
    },
    coverHtml,
    titleHtml,
    notionButtonHtml,
    hrHtml,
    contentHtml,
    hrHtml,
    footerHtml,
  )

  return [
    "<!DOCTYPE html>",
    el(
      "html",
      { lang },
      el(
        "head",
        {},
        el("meta", { "http-equiv": "Content-Type", content: "text/html; charset=UTF-8" }),
        el("meta", { name: "viewport", content: "width=device-width, initial-scale=1.0" }),
        el("title", {}, text(titleText)),
      ),
      el(
        "body",
        {
          style: {
            backgroundColor: "#ffffff",
            margin: "0",
            lineHeight: "1.5",
            fontFamily: FONT_FAMILY,
            boxSizing: "border-box",
            // Break lines between words. Korean words stay whole (keep-all); only a word
            // longer than the line, such as a long URL, breaks inside.
            wordBreak: lang?.startsWith("ko") ? "keep-all" : "normal",
            // word-wrap for Outlook on Windows and older Apple Mail, which drop "anywhere"
            wordWrap: "break-word",
            overflowWrap: "anywhere",
            padding: "24px 16px",
            fontSize: "16px",
            color: DEFAULT_COLOR,
          },
        },
        renderPreheader(preheader),
        bodyContent,
      ),
    ),
  ].join("")
}

// Fills the inbox preview after the preheader so it doesn't run on into the title and the
// "View on Notion" label.
const PREHEADER_FILLER = "&#847;&zwnj;&nbsp;".repeat(80)

function renderPreheader(preheader: string): string {
  if (!preheader) return ""
  return el(
    "div",
    {
      style: {
        display: "none",
        maxHeight: "0",
        overflow: "hidden",
        msoHide: "all",
        fontSize: "1px",
        lineHeight: "1px",
        color: "#ffffff",
        opacity: 0,
      },
    },
    text(preheader),
    PREHEADER_FILLER,
  )
}
