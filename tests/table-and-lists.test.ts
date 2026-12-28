import { describe, it, expect } from "vitest"
import { block, children, rt } from "./fixtures/coverage"
import { formatListNumber } from "../src/blocks/list-number"
import { renderBlocks } from "./helpers"

describe("table headers", () => {
  const row = (id: string, ...cells: string[]) => block(id, "table_row", { cells: cells.map((c) => [rt(c)]) })
  const draw = (has_column_header: boolean, has_row_header: boolean) => {
    const html = renderBlocks([block("t1", "table", { has_column_header, has_row_header, table_width: 2 }, true)], {
      t1: children([row("r1", "A1", "B1"), row("r2", "A2", "B2")]),
    })
    return [...html.matchAll(/<(th|td) [^>]*>(?:(?!<\/t[hd]>).)*?>([AB]\d)</g)].filter((m) => m[2]).map((m) => m[2] + ":" + m[1])
  }

  it("draws the first row, the first column, both or none as headers", () => {
    expect(draw(true, false)).toEqual(["A1:th", "B1:th", "A2:td", "B2:td"])
    expect(draw(false, true)).toEqual(["A1:th", "B1:td", "A2:th", "B2:td"])
    expect(draw(true, true)).toEqual(["A1:th", "B1:th", "A2:th", "B2:td"])
    expect(draw(false, false)).toEqual(["A1:td", "B1:td", "A2:td", "B2:td"])
  })

  it("sets a header apart with grey, aligned like the other cells", () => {
    const html = renderBlocks([block("t1", "table", { has_column_header: true, has_row_header: false, table_width: 1 }, true)], {
      t1: children([row("r1", "Head")]),
    })
    expect(html).toMatch(/<th style="[^"]*background-color:rgb\(247, 246, 243\)[^"]*font-weight:500[^"]*text-align:left/)
  })
})

describe("numbered lists", () => {
  const item = (id: string, extra: object = {}) =>
    block(id, "numbered_list_item", { rich_text: [rt("item")], color: "default", ...extra })
  const numbers = (blocks: object[]) => [...renderBlocks(blocks).matchAll(/<span>([^<]+)\.<\/span>/g)].map((m) => m[1])

  it("counts from 1 again after another block", () => {
    const paragraph = block("p", "paragraph", { rich_text: [rt("x")], color: "default" })
    expect(numbers([item("1"), item("2"), paragraph, item("3")])).toEqual(["1", "2", "1"])
  })

  it("starts where the first item says and counts in its format", () => {
    expect(numbers([item("1", { list_start_index: 5 }), item("2")])).toEqual(["5", "6"])
    expect(numbers([item("1", { list_format: "letters", list_start_index: 26 }), item("2")])).toEqual(["z", "aa"])
    expect(numbers([item("1", { list_format: "roman", list_start_index: 3 }), item("2")])).toEqual(["iii", "iv"])
  })

  it("begins a new list right after another one", () => {
    const two = [item("1", { list_start_index: 3, list_format: "roman" }), item("2"), item("3", { list_start_index: 5, list_format: "letters" }), item("4")]
    expect(numbers(two)).toEqual(["iii", "iv", "e", "f"])
  })

  it("writes letters and roman numbers", () => {
    expect([1, 26, 27, 52, 53, 702, 703].map((n) => formatListNumber(n, "letters"))).toEqual(["a", "z", "aa", "az", "ba", "zz", "aaa"])
    expect([4, 9, 14, 40, 1994].map((n) => formatListNumber(n, "roman"))).toEqual(["iv", "ix", "xiv", "xl", "mcmxciv"])
    expect(formatListNumber(0, "letters")).toBe("0")
  })
})

describe("columns", () => {
  it("keeps the place of an empty column", () => {
    const col = (id: string, width_ratio: number, hasChildren: boolean) => block(id, "column", { width_ratio }, hasChildren)
    const html = renderBlocks([block("c", "column_list", {}, true)], {
      c: children([col("c1", 0.25, false), col("c2", 0.5, true), col("c3", 0.25, false)]),
      c2: children([block("p", "paragraph", { rich_text: [rt("Middle")], color: "default" })]),
    })
    expect([...html.matchAll(/<td style="width:(25|50)%/g)].map((m) => m[1])).toEqual(["25", "50", "25"])
  })
})
