import { Client, isFullBlock, isFullPage } from "@notionhq/client"
import type {
  BlockObjectResponse,
  DatabaseObjectResponse,
  ListBlockChildrenResponse,
  PageObjectResponse,
} from "@notionhq/client/build/src/api-endpoints"
import type { RenderFromNotionOptions, RenderResult } from "./types/index"
import type { ExtraData, ExtraInfo } from "./types/internal"
import { fetchBookmarkMeta } from "./bookmark-meta"
import { renderNotionEmail } from "./render"
import { getPageTitle, extractPageIcon } from "./utils"
import { meetingNotesOf } from "./blocks/meeting-notes"

// Blocks nested deeper than this are left out
const MAX_DEPTH = 30

// Notion allows 180 requests a minute for a connection and answers more with 429 and the seconds to wait. A page
// with hundreds of toggles needs that wait. The SDK waits only from 5.10 on and twice, so the reader does it itself.
const MAX_REQUESTS_AT_A_TIME = 10
const MAX_RETRIES = 4
const RETRY_STATUSES = [429, 500, 502, 503, 504, 529]

/** Fetch a Notion page and all supplementary data, then render to HTML */
export async function fetchAndRender(
  input: RenderFromNotionOptions,
): Promise<RenderResult> {
  const reader = new PageReader(new Client({ auth: input.token, retry: false }))

  const [page, children] = await Promise.all([reader.page(input.pageId), reader.children(input.pageId)])
  if (!page) {
    throw new Error("Could not retrieve full page data")
  }

  const extraData: ExtraData = {}
  await reader.collectExtraData(children, extraData)

  const html = renderNotionEmail(page, children, extraData, input.options)

  return {
    html,
    title: getPageTitle(page),
    icon: extractPageIcon(page),
    url: page.url,
    isPublicPage: !!page.public_url,
  }
}

/** Reads one page through the API, a few requests at a time */
class PageReader {
  private running = 0
  private waiting: (() => void)[] = []
  private stoppedBy: unknown
  private pages = new Map<string, Promise<PageObjectResponse | undefined>>()

  constructor(private notion: Client) {}

  private async request<T>(send: () => Promise<T>): Promise<T> {
    // A request that ends hands its place to the next in line, so the count stays as it is
    if (this.running < MAX_REQUESTS_AT_A_TIME) this.running++
    else await new Promise<void>((resolve) => this.waiting.push(resolve))
    try {
      for (let attempt = 0; ; attempt++) {
        // The request limit ended the reading: what still waits in line would only add to it
        if (this.stoppedBy) throw this.stoppedBy
        try {
          return await send()
        } catch (error) {
          if (attempt === MAX_RETRIES && isRateLimit(error)) this.stoppedBy = error
          if (attempt === MAX_RETRIES || !RETRY_STATUSES.includes(statusOf(error))) throw error
          await new Promise((resolve) => setTimeout(resolve, retryDelay(error, attempt)))
        }
      }
    } finally {
      const next = this.waiting.shift()
      if (next) next()
      else this.running--
    }
  }

  /** A page, or undefined when the connection sees only a part of it. Many links to one page take one request. */
  page(pageId: string): Promise<PageObjectResponse | undefined> {
    let page = this.pages.get(pageId)
    if (!page) {
      page = this.request(() => this.notion.pages.retrieve({ page_id: pageId })).then((response) =>
        isFullPage(response) ? response : undefined,
      )
      this.pages.set(pageId, page)
    }
    return page
  }

  async children(blockId: string): Promise<ListBlockChildrenResponse> {
    let results: ListBlockChildrenResponse["results"] = []
    let cursor: string | undefined

    do {
      const response = await this.request(() =>
        this.notion.blocks.children.list({ block_id: blockId, start_cursor: cursor, page_size: 100 }),
      )
      results = results.concat(response.results)
      cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined
    } while (cursor)

    return {
      object: "list",
      results,
      has_more: false,
      next_cursor: null,
      type: "block",
      block: {},
    } as ListBlockChildrenResponse
  }

  /** What the blocks need beyond themselves: children, linked pages and databases, bookmark cards */
  async collectExtraData(blocks: ListBlockChildrenResponse, extraData: ExtraData, depth = 0): Promise<void> {
    if (depth >= MAX_DEPTH) return
    await Promise.all(
      blocks.results.filter(isFullBlock).map((block) => this.collectForBlock(block, extraData, depth)),
    )
  }

  private async addChildren(
    blockId: string,
    children: ListBlockChildrenResponse,
    extraData: ExtraData,
    depth: number,
  ): Promise<void> {
    extraData[blockId] = { type: "page_children", info: children }
    await this.collectExtraData(children, extraData, depth + 1)
  }

  private async collectForBlock(block: BlockObjectResponse, extraData: ExtraData, depth: number): Promise<void> {
    // The block is drawn without this (a plain line, a link to Notion) when it can't be read
    const store = async (read: () => Promise<ExtraInfo | undefined>) => {
      const info = await read().catch(ignoreUnreadable)
      if (info) extraData[block.id] = info
    }
    const pageInfo = (id: string) => async (): Promise<ExtraInfo | undefined> => {
      const info = await this.page(id)
      return info && { type: "page", info }
    }
    const databaseInfo = (id: string) => async (): Promise<ExtraInfo> => ({
      type: "database",
      info: (await this.request(() => this.notion.databases.retrieve({ database_id: id }))) as DatabaseObjectResponse,
    })

    switch (block.type) {
      // Only the summary and notes sections, by the IDs that the block points to, not the transcript
      case "transcription":
      case "meeting_notes": {
        const sections = meetingNotesOf(block).children
        await Promise.all(
          [sections?.summary_block_id, sections?.notes_block_id].map(async (id) => {
            const children = id && (await this.children(id).catch(ignoreUnreadable))
            if (children) await this.addChildren(id, children, extraData, depth)
          }),
        )
        return
      }
      case "bookmark":
        if (block.bookmark.url) {
          extraData[block.id] = { type: "bookmark", info: await fetchBookmarkMeta(block.bookmark.url) }
        }
        return
      case "child_page":
        return store(pageInfo(block.id))
      case "child_database":
        return store(databaseInfo(block.id))
      case "link_to_page":
        if (block.link_to_page.type === "page_id") return store(pageInfo(block.link_to_page.page_id))
        if (block.link_to_page.type === "database_id") return store(databaseInfo(block.link_to_page.database_id))
        return
      default:
        if (block.has_children) await this.addChildren(block.id, await this.children(block.id), extraData, depth)
    }
  }
}

function statusOf(error: unknown): number {
  return Number((error as { status?: unknown } | null)?.status)
}

const isRateLimit = (error: unknown) => statusOf(error) === 429

/** Milliseconds that Notion asks to wait, or 1, 2, 4 and 8 seconds when it names none */
function retryDelay(error: unknown, attempt: number): number {
  const headers = (error as { headers?: { get?: (name: string) => string | null } }).headers
  const seconds = headers?.get?.("retry-after")
  return seconds && Number(seconds) >= 0 ? Number(seconds) * 1000 : 1000 * 2 ** attempt
}

/** A part that can't be read is left out. The request limit is no such part: half an email would go unnoticed. */
function ignoreUnreadable(error: unknown): undefined {
  if (isRateLimit(error)) throw error
}
