export type NumberedListFormat = "numbers" | "letters" | "roman"

const ROMAN: [number, string][] = [
  [1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"],
  [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"],
]

/** The number of a list item as Notion writes it: 3, c or iii */
export function formatListNumber(n: number, format: NumberedListFormat): string {
  if (n < 1 || format === "numbers") return String(n)
  let rest = n
  let out = ""
  if (format === "letters") {
    for (; rest > 0; rest = Math.floor((rest - 1) / 26)) out = String.fromCharCode(97 + ((rest - 1) % 26)) + out
    return out
  }
  for (const [value, letters] of ROMAN) {
    for (; rest >= value; rest -= value) out += letters
  }
  return out
}
