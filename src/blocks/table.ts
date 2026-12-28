import { isFullBlock } from "@notionhq/client"
import type {
  TableBlockObjectResponse,
  TableRowBlockObjectResponse,
} from "@notionhq/client/build/src/api-endpoints"
import { el } from "../html"
import { Color, ColorMap, TEXT_STYLES } from "../constants"
import { renderRichTexts } from "../richtext"
import type { RenderContext, PageChildrenExtraInfo } from "../types/internal"
import type { StyleProps } from "../types/style"

/** Set against what mail apps give a <th> of their own: bold and centered */
const HEADER_STYLE: StyleProps = {
  backgroundColor: "rgb(247, 246, 243)",
  fontWeight: 500,
  textAlign: "left",
}

function renderTableRow(
  block: TableRowBlockObjectResponse,
  isHeader: (column: number) => boolean,
): string {
  if (!block.table_row) return ""

  const columnWidth = `${100 / block.table_row.cells.length}%`

  const cells = block.table_row.cells
    .map((items, index) =>
      el(
        isHeader(index) ? "th" : "td",
        {
          style: {
            ...(isHeader(index) ? HEADER_STYLE : {}),
            border: "1px solid rgb(233, 233, 231)",
            maxWidth: "240px",
            height: "100%",
            width: columnWidth,
            verticalAlign: "top",
            padding: "0px",
          },
        },
        el(
          "div",
          { style: { padding: "0.4375em 0.5625em", ...TEXT_STYLES.TABLE } },
          renderRichTexts(items, Color.Default),
        ),
      ),
    )
    .join("")

  return el(
    "tr",
    {
      style: {
        boxSizing: "border-box",
        borderSpacing: "0px",
        borderCollapse: "collapse",
      },
    },
    cells,
  )
}

export function renderTable(
  block: TableBlockObjectResponse,
  ctx: RenderContext,
): string {
  const childrenInfo = ctx.extraData[block.id] as PageChildrenExtraInfo | undefined
  if (!childrenInfo) return ""

  const { has_column_header, has_row_header } = block.table
  const rows = childrenInfo.info.results
    .map((b, rowIndex) => {
      if (!isFullBlock(b) || b.type !== "table_row") return ""
      return renderTableRow(b, (column) => (has_column_header && rowIndex === 0) || (has_row_header && column === 0))
    })
    .join("")

  return el(
    "div",
    { style: { paddingTop: "0.5em", paddingBottom: "1.125em" } },
    el(
      "table",
      {
        style: {
          borderCollapse: "collapse",
          width: "100%",
          color: ColorMap.default,
        },
      },
      rows,
    ),
  )
}
