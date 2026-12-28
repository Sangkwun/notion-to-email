# notion-to-email

**Write in Notion. Send as email.**

<p align="center">
  <img src="assets/preview.png" alt="notion-to-email preview" width="700" />
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/notion-to-email"><img src="https://img.shields.io/npm/v/notion-to-email" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/notion-to-email"><img src="https://img.shields.io/npm/dm/notion-to-email" alt="npm downloads" /></a>
  <img src="https://img.shields.io/bundlephobia/minzip/notion-to-email" alt="bundle size" />
  <a href="https://github.com/Sangkwun/notion-to-email/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/notion-to-email" alt="license" /></a>
</p>

---

Give it a Notion page ID, get back email HTML that works in Gmail, Outlook, and Apple Mail.

```typescript
import { renderFromNotion } from 'notion-to-email'

const { html, title } = await renderFromNotion({
  pageId: 'your-page-id',
  token: 'your-notion-token',
})

// Pass html to SES, SendGrid, Nodemailer, etc.
```

## Install

```bash
npm install notion-to-email @notionhq/client
```

`@notionhq/client` is a peer dependency. Requires Node 18+.

## Usage

### Library

```typescript
import { renderFromNotion } from 'notion-to-email'

const result = await renderFromNotion({
  pageId: 'your-page-id',
  token: 'your-notion-token',
})

result.html   // Full HTML email document
result.title  // Page title
result.icon   // Page icon (emoji or URL)
result.url    // Notion page URL
```

### CLI

```bash
# Output HTML to stdout
npx notion-to-email <page-id> --token secret_xxx

# Save to file
npx notion-to-email <page-id> -o email.html

# Use environment variable
export NOTION_TOKEN=secret_xxx
npx notion-to-email <page-id>

# Notion URL works too
npx notion-to-email https://notion.so/My-Page-abc123
```

### Claude Code skill

```bash
claude plugin marketplace add Sangkwun/notion-to-email
claude plugin install notion-to-email@notion-to-email

# Then in Claude Code:
/notion-to-email:notion-to-email <page-id>
```

## Options

```typescript
await renderFromNotion({
  pageId: 'your-page-id',
  token: 'your-token',
  options: {
    // Proxy private page images through your own CDN
    resolveImageUrl: (url, context) => {
      // context: { blockId, blockType, pageId, isPublicPage, usage }
      return `https://your-cdn.com/proxy?url=${encodeURIComponent(url)}`
    },

    header: {
      showNotionButton: true,          // Show "View on Notion" button (default: true)
      notionButtonLabel: 'Open in Notion',
    },

    footer: '<p>Sent via My App</p>',  // HTML string, or false to disable

    // <html lang>. Default: read from the page text ('ko' or 'ja'), none for Latin text
    lang: 'en',                        // or false to leave it out

    // Inbox preview text. Default: the first line of the page body
    preheader: 'This week in short',   // or false to leave it out

    // 'hide' | 'placeholder' | ((blockType) => string)
    onUnsupportedBlock: 'placeholder',

    labels: {
      viewOnNotion: 'View on Notion',
      unsupportedBlock: 'View on Notion',
      meetingSummary: 'Summary',         // AI meeting notes headings
      meetingNotes: 'Notes',
    },
  },
})
```

### Pre-fetched data

When you need control over the fetch process — for example, to upload images to your own storage before rendering:

```typescript
import { renderNotionEmail } from 'notion-to-email'
import type { ExtraData } from 'notion-to-email'

const html = renderNotionEmail(page, children, extraData, options)
```

## Supported Blocks

| Block Type | Status |
|---|---|
| Paragraph | ✅ |
| Heading 1–4 | ✅ |
| Bulleted / Numbered List | ✅ |
| To-Do | ✅ |
| Toggle / Toggle heading | ✅ shown open, an email can't fold |
| Quote | ✅ |
| Callout | ✅ |
| Divider | ✅ |
| Code | ✅ |
| Equation | ✅ |
| Image | ✅ |
| Video | ✅ YouTube (watch, youtu.be, Shorts) as a thumbnail; other videos as a link card |
| Embed / PDF / Audio / Link preview | ✅ as a link card |
| File | ✅ |
| Bookmark | ✅ |
| Table | ✅ |
| Column List | ✅ |
| Child Page | ✅ |
| Child Database | ✅ |
| Synced Block | ✅ |
| Link to Page | ✅ |
| Table of Contents | ✅ |
| Tabs | ✅ each tab's label and content |
| AI meeting notes | ✅ summary and notes (not the transcript) |

Rich text: **bold**, *italic*, ~~strikethrough~~, `code`, underline, colors, links, inline equations, mentions (user, date, page, database, link, custom emoji)

Icons: emoji, uploaded or external images, custom emoji, and Notion's built-in icons

## Used By

<a href="https://notionto.email">
  <img src="https://notionto.email/images/notion-to-email.png" alt="notionto.email" width="24" height="24" style="vertical-align: middle" />
  <strong>notionto.email</strong>
</a> — Send Notion pages as beautiful emails

## License

MIT
