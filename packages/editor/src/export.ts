import { getPaper, PAPER_CSS, paperVars, varsToStyle, type LineLength, type Paper } from '@pencilt/themes'
import { findFont, fontStack, googleFontsHref } from '@pencilt/ui'
import { chapterParts, type BookChapter } from './book'
import { parseMarkdown } from './markdown'
import { escapeHTML, sanitizeHTML } from './sanitize'

export interface HtmlExportOptions {
  title?: string
  paperId?: string
  paper?: Paper
  readingFont?: string
  textSize?: number
  lineLength?: LineLength
}

function htmlDocument(title: string, inner: string, options: HtmlExportOptions, extraCss = ''): string {
  const paper = options.paper ?? getPaper(options.paperId)
  const family = options.readingFont ?? paper.readingFont
  const vars = paperVars(paper, 'light', {
    textSize: options.textSize ?? 20,
    lineLength: options.lineLength ?? 'book',
    fontStack: fontStack(family)
  })
  const fontLink = findFont(family) ? `<link rel="stylesheet" href="${googleFontsHref(family)}">` : ''

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Pencilt">
<title>${escapeHTML(title)}</title>
${fontLink}
<style>
:root { --font-sans: ui-sans-serif, system-ui, sans-serif; --font-mono: ui-monospace, 'SFMono-Regular', Menlo, monospace; }
html { background: ${paper.light.canvas}; }
body { margin: 0; padding: 72px 24px 96px; display: flex; justify-content: center; }
.pencilt-paper { ${varsToStyle(vars)}; width: 100%; padding-left: 1.6em; }
${PAPER_CSS}
@media print { html { background: none; } body { padding: 0; } }
${extraCss}</style>
</head>
<body>
<article class="pencilt-paper" data-quote="${paper.quote}">
${inner}
</article>
</body>
</html>
`
}

export function exportToHTML(markdown: string, options: HtmlExportOptions = {}): string {
  return htmlDocument(options.title ?? 'Untitled', sanitizeHTML(parseMarkdown(markdown)), options)
}

export function exportBookToHTML(chapters: BookChapter[], options: HtmlExportOptions & { title: string }): string {
  const parts = chapters.map((chapter, index) => ({ ...chapterParts(chapter), id: `chapter-${index + 1}` }))
  const contents = parts.map((p) => `<li><a href="#${p.id}">${escapeHTML(p.title)}</a></li>`).join('\n')
  const sections = parts
    .map(
      (p) =>
        `<section class="chapter" id="${p.id}">\n<h1>${escapeHTML(p.title)}</h1>\n${sanitizeHTML(parseMarkdown(p.body))}\n</section>`
    )
    .join('\n')
  const inner = `<h1>${escapeHTML(options.title)}</h1>
<nav class="contents" aria-label="Contents">
<h2>Contents</h2>
<ol>
${contents}
</ol>
</nav>
${sections}`
  return htmlDocument(
    options.title,
    inner,
    options,
    '.chapter { margin-top: 4em; }\n@media print { .chapter { break-before: page; margin-top: 0; } }\n'
  )
}
