import type { ExtraData } from "../src/types/internal"
import type { RenderOptions } from "../src/types/index"
import { renderNotionEmail } from "../src/render"
import { list, page } from "./fixtures/coverage"

/** Body of the email that holds these blocks (without the preheader, which repeats the text) */
export function renderBlocks(blocks: object[], extraData: object = {}, options: RenderOptions = {}, pageFields = {}): string {
  return renderNotionEmail({ ...page, ...pageFields }, list(blocks), extraData as ExtraData, { preheader: false, ...options })
}

/** Style of the element that directly holds this text */
export function styleOf(html: string, text: string): string {
  const at = html.indexOf(`>${text}<`)
  if (at < 0) throw new Error(`"${text}" is not in the email`)
  return html.slice(html.lastIndexOf("<", at), at).match(/style="([^"]*)"/)?.[1] ?? ""
}
