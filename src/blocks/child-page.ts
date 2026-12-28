import type { ChildPageBlockObjectResponse } from "@notionhq/client/build/src/api-endpoints"
import { text } from "../html"
import { notionUrl, pageUrl } from "../utils"
import { renderPageRow } from "./page-row"
import type { RenderContext, PageExtraInfo } from "../types/internal"

export function renderChildPage(
  block: ChildPageBlockObjectResponse,
  ctx: RenderContext,
): string {
  const page = (ctx.extraData[block.id] as PageExtraInfo | undefined)?.info
  return renderPageRow({
    block,
    href: page ? pageUrl(page) : notionUrl(block.id),
    icon: page?.icon,
    title: text(block.child_page.title || "Untitled"),
    ctx,
  })
}
