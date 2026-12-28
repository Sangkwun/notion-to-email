import type { FileBlockObjectResponse } from "@notionhq/client/build/src/api-endpoints"
import { el, section, row, column, a, img, text } from "../html"
import { TEXT_STYLES } from "../constants"
import { renderCaption } from "./caption"
import { notionBlockUrl } from "./link-card"
import type { RenderContext } from "../types/internal"

export function renderFile(
  block: FileBlockObjectResponse,
  ctx: RenderContext,
): string {
  const sourceUrl = block.file.type === "external" ? block.file.external?.url : block.file.file?.url
  // Empty placeholder (nothing selected in Notion) or a type without a URL
  if (!sourceUrl) return ""
  // Uploaded files link to the block on Notion because their URLs expire after an hour
  const href = block.file.type === "external" ? sourceUrl : notionBlockUrl(ctx, block.id)

  const line = section(
    {
      style: {
        margin: "1px 0",
        padding: "0.1875em 0.125em",
        tableLayout: "auto",
      },
    },
    row(
      {},
      column(
        {
          style: {
            width: "1.5em",
            height: "1.5em",
            paddingRight: "0.125em",
          },
        },
        img({
          width: 20,
          height: 20,
          style: { width: "1.2375em", height: "1.2375em" },
          src: `${ctx.assetBaseUrl}/images/file_black.png`,
        }),
      ),
      column(
        {
          style: { marginRight: "0.125em", verticalAlign: "middle" },
        },
        a(
          {
            href,
            style: { color: "inherit", display: "inline-block" },
          },
          el(
            "p",
            {
              style: {
                ...TEXT_STYLES.DEFAULT,
                whiteSpace: "pre",
                wordBreak: "break-all",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxHeight: "1.3em",
                width: "fit-content",
                maxWidth: "400px",
                margin: "0",
                lineHeight: "1.3em",
              },
            },
            text(block.file.name),
          ),
        ),
      ),
    ),
  )
  return line + renderCaption(block.file.caption)
}
