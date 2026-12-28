import type { LinkToPageBlockObjectResponse } from "@notionhq/client/build/src/api-endpoints"
import { text } from "../html"
import { Color } from "../constants"
import { renderRichTexts } from "../richtext"
import { getTitleFromPage, notionUrl, pageUrl } from "../utils"
import { renderDatabaseLinkView } from "./child-database/link-view"
import { viewOnNotionLabel } from "./link-card"
import { renderNotSupported, NotSupportedType } from "./not-supported"
import { renderPageRow } from "./page-row"
import type { RenderContext } from "../types/internal"

export function renderLinkToPage(
  block: LinkToPageBlockObjectResponse,
  ctx: RenderContext,
): string {
  const target = block.link_to_page
  const extraInfo = ctx.extraData[block.id]

  if (target.type === "page_id") {
    // Without the page's data (no access to it) the line still leads to the page
    if (extraInfo?.type !== "page") {
      return renderPageRow({
        block,
        href: notionUrl(target.page_id),
        icon: undefined,
        title: text(viewOnNotionLabel(ctx)),
        ctx,
      })
    }
    const page = extraInfo.info
    const richTitle = getTitleFromPage(page)
    const title = renderRichTexts(richTitle, Color.Default)
    return renderPageRow({
      block,
      href: pageUrl(page),
      icon: page.icon,
      // A title that holds a link of its own (a page mention) can't sit inside this one
      title: title.includes("<a ") ? text(richTitle.map((rt) => rt.plain_text).join("")) : title || text("Untitled"),
      ctx,
    })
  }

  if (target.type === "database_id") {
    const database = extraInfo?.type === "database" ? extraInfo.info : undefined
    const title = database
      ? database.title?.map((rt) => rt.plain_text).join("") || "Untitled"
      : viewOnNotionLabel(ctx)
    return renderDatabaseLinkView(title, database ? pageUrl(database) : notionUrl(target.database_id), ctx)
  }

  return renderNotSupported(NotSupportedType.NOT_SUPPORTED, ctx, block.type)
}
