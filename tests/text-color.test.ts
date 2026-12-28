import { describe, it, expect } from "vitest"
import { block, children, rt } from "./fixtures/coverage"
import { renderBlocks, styleOf } from "./helpers"

const RED = "color:#cf5148"
const DEFAULT = "color:#2c2c2b"

describe("text in a colored block", () => {
  it.each(["paragraph", "bulleted_list_item", "numbered_list_item", "to_do", "toggle", "quote", "callout", "heading_2"])(
    "takes the color of a %s",
    (type) => {
      const draw = (color: string) => styleOf(renderBlocks([block("b1", type, { rich_text: [rt("Words")], color, icon: null })]), "Words")
      expect(draw("red")).toContain(RED)
      expect(draw("red_background")).toContain(DEFAULT)
      expect(draw("default")).toContain(DEFAULT)
    },
  )

  it("keeps a color of its own", () => {
    const own = { ...rt("Blue"), annotations: { ...rt("").annotations, color: "blue" } }
    expect(styleOf(renderBlocks([block("b1", "paragraph", { rich_text: [own], color: "red" })]), "Blue")).toContain("color:#387dc9")
  })

  it("greys out and strikes through a checked to-do", () => {
    const style = styleOf(renderBlocks([block("b1", "to_do", { rich_text: [rt("Done")], color: "red", checked: true })]), "Done")
    expect(style).toContain("color:#7d7a75")
    expect(style).toContain("line-through")
  })

  it("draws the background of a table of contents", () => {
    const toc = (color: string) => renderBlocks([block("b1", "table_of_contents", { color })])
    expect(toc("gray_background")).toContain("background:#f9f8f7")
    expect(toc("gray")).toContain("color:#7d7a75")
  })
})

describe("text decoration", () => {
  it("draws underline and strikethrough together", () => {
    const both = { ...rt("Both"), annotations: { ...rt("").annotations, underline: true, strikethrough: true } }
    // Two elements: Outlook on Windows draws nothing for "text-decoration:underline line-through"
    expect(renderBlocks([block("b1", "paragraph", { rich_text: [both], color: "default" })])).toMatch(
      /<span style="[^"]*text-decoration:underline"><s>Both<\/s><\/span>/,
    )
  })
})

describe("spaces", () => {
  const draw = (...parts: string[]) => renderBlocks([block("b1", "paragraph", { rich_text: parts.map((p) => rt(p)), color: "default" })])

  it("lets a line break between formatted parts", () => {
    expect(draw("Read the ", "docs", " and go")).toContain(">Read the </span>")
    expect(draw("Read the ", "docs", " and go")).toContain("> and go</span>")
  })

  it("keeps the space that indents a line and a paragraph that is only a space", () => {
    expect(draw("Items:\n one", " two\n", " three")).toContain("Items:<br />\u00A0one</span>")
    expect(draw("Items:\n one", " two\n", " three")).toContain("> two<br />")
    expect(draw("Items:\n one", " two\n", " three")).toContain(">\u00A0three</span>")
    expect(draw(" ")).toContain(">\u00A0</span>")
  })

  it("keeps runs of spaces", () => {
    expect(draw("a   b")).toContain(">a\u00A0\u00A0 b</span>")
  })
})

describe("nested content", () => {
  it("draws a toggle's contents in a colored toggle", () => {
    const html = renderBlocks([block("t1", "toggle", { rich_text: [rt("Label")], color: "red" }, true)], {
      t1: children([block("p1", "paragraph", { rich_text: [rt("Inside")], color: "default" })]),
    })
    expect(styleOf(html, "Label")).toContain(RED)
    expect(styleOf(html, "Inside")).toContain(DEFAULT)
  })
})
