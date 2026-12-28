import { section, row, column, a, img, text } from "../../html"
import type { RenderContext } from "../../types/internal"

/** A line with the database icon and the linked title of a database */
export function renderDatabaseLinkView(title: string, href: string, ctx: RenderContext): string {
  return section(
    { style: { margin: "1px 0", padding: "0.1875em 0.125em" } },
    row(
      {},
      column(
        {
          style: {
            width: "1.5em",
            height: "1.5em",
            paddingRight: "0.125em",
            verticalAlign: "middle",
          },
        },
        img({
          width: 20,
          height: 20,
          style: { width: "1.2375em", height: "1.2375em" },
          src: `${ctx.assetBaseUrl}/images/table.png`,
        }),
      ),
      column(
        { style: { marginRight: "0.125em", verticalAlign: "middle" } },
        a(
          {
            href,
            style: {
              color: "inherit",
              textDecoration: "none",
              fontSize: "1em",
              fontWeight: 500,
              lineHeight: "1.5em",
              borderBottom: "1px solid rgba(55, 53, 47, 0.16)",
            },
          },
          text(title),
        ),
      ),
    ),
  )
}
