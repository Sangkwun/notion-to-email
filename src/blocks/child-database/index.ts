import type { ChildDatabaseBlockObjectResponse } from "@notionhq/client/build/src/api-endpoints"
import { renderDatabaseLinkView } from "./link-view"
import { el } from "../../html"
import { notionUrl, pageUrl } from "../../utils"
import type { RenderContext } from "../../types/internal"

export function renderChildDatabase(
  block: ChildDatabaseBlockObjectResponse,
  ctx: RenderContext,
): string {
  const extraInfo = ctx.extraData[block.id]
  const database = extraInfo?.type === "database" || extraInfo?.type === "database_query" ? extraInfo.info : undefined
  const viewType = extraInfo?.type === "database_query" ? (extraInfo.viewType ?? "link") : "link"

  return wrapDatabaseBlock(
    block.id,
    viewType,
    renderDatabaseLinkView(
      block.child_database.title || "Untitled",
      database ? pageUrl(database) : notionUrl(block.id),
      ctx,
    ),
  )
}

function wrapDatabaseBlock(blockId: string, viewType: string, content: string): string {
  return el(
    "section",
    {
      "data-block-id": blockId,
      "data-block-type": "child_database",
      "data-view-type": viewType,
      style: { position: "relative" },
    },
    content,
  )
}
