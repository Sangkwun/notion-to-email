import type { ImageBlockObjectResponse } from "@notionhq/client/build/src/api-endpoints"
import { el, img } from "../html"
import { renderCaption } from "./caption"
import { renderNotSupported, NotSupportedType } from "./not-supported"
import type { RenderContext } from "../types/internal"

export function renderImage(
  block: ImageBlockObjectResponse,
  ctx: RenderContext,
): string {
  // Skip images without a URL: empty placeholders (no image selected in Notion) and unknown types
  const sourceUrl =
    block.image.type === "external" ? block.image.external?.url : block.image.file?.url
  if (!sourceUrl) return ""

  if (block.image.type === "external") {
    if (sourceUrl.includes(".svg")) {
      return renderNotSupported(NotSupportedType.SVG_IMAGE, ctx)
    }
    return el(
      "div",
      { style: { margin: "0.25em 0" } },
      el("div", { style: { lineHeight: 0 } },
        img({
          src: sourceUrl,
          alt: "image",
          width: "100%",
          height: "auto",
        }),
      ),
      renderCaption(block.image.caption),
    )
  }

  if (sourceUrl.includes(".svg")) {
    return renderNotSupported(NotSupportedType.SVG_IMAGE, ctx)
  }

  const imageUrl = ctx.resolveImageUrl(sourceUrl, {
    blockId: block.id,
    blockType: "image",
    pageId: ctx.page.id,
    isPublicPage: ctx.isPublicPage,
    usage: "image",
  })
  // The resolver answers "" for a URL it can't read
  if (!imageUrl) return ""

  return el(
    "div",
    { style: { margin: "0.25em 0" } },
    el("div", { style: { lineHeight: 0 } },
      img({
        src: imageUrl,
        alt: "image",
        width: "100%",
        height: "auto",
        style: {
          objectFit: "cover",
          objectPosition: "center",
        },
      }),
    ),
    renderCaption(block.image.caption),
  )
}
