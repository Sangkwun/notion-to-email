const ID_AT_THE_END = /(?<![0-9a-f])([0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i

/** Page ID in a Notion URL, a "My-Page-<id>" slug or an ID with or without dashes. Anything else stays as given. */
export function extractPageId(input: string): string {
  const candidates = [input]
  try {
    const url = new URL(input)
    // A page opened over a database comes first: …/<database>?v=<view>&p=<page>
    candidates.unshift(url.searchParams.get("p") ?? "", url.pathname.replace(/\/+$/, ""))
  } catch {
    // Not a URL
  }
  for (const candidate of candidates) {
    const id = candidate.match(ID_AT_THE_END)?.[1]
    if (id) return id.replaceAll("-", "").toLowerCase()
  }
  return input
}
