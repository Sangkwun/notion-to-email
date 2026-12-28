import type { BlockObjectResponse, PageObjectResponse } from "@notionhq/client/build/src/api-endpoints"
import { el, section, row, column, a, img } from "../html"
import { TEXT_STYLES } from "../constants"
import { renderIconImg } from "./icon-img"
import type { RenderContext } from "../types/internal"

/** A line with a page's icon and its linked title (child page, link to a page). */
export function renderPageRow(options: {
  block: BlockObjectResponse
  href: string
  icon: PageObjectResponse["icon"] | undefined
  title: string
  ctx: RenderContext
}): string {
  const { block, href, icon, title, ctx } = options

  const iconCell = column(
    { style: { width: "1.5em", height: "1.5em", paddingRight: "0.125em" } },
    icon
      ? renderIconImg(icon, ctx, {
          externalIconSize: 20,
          emojiIconSize: 20,
          fileIconSize: 20,
          block,
        })
      : img({
          width: 20,
          height: 20,
          style: { width: "1.2375em", height: "1.2375em" },
          src: `${ctx.assetBaseUrl}/images/${block.has_children ? "page.png" : "page-empty.png"}`,
        }),
  )

  const titleCell = column(
    { style: { marginRight: "0.125em", verticalAlign: "middle" } },
    a(
      { href, style: { color: "inherit", width: "fit-content", display: "block" } },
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
            fontWeight: 500,
            margin: "0",
            borderBottom: "1px solid rgba(55, 53, 47, 0.16)",
            lineHeight: "1.3em",
          },
        },
        title,
      ),
    ),
  )

  return section({ style: { margin: "1px 0", padding: "0.1875em 0.125em" } }, row({}, iconCell, titleCell))
}
