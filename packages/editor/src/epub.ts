import { getPaper, PAPER_CSS, paperVars, varsToStyle, type Paper } from '@pencilt/themes'
import { fontStack } from '@pencilt/ui'
import { chapterParts, type BookChapter } from './book'
import { parseMarkdown } from './markdown'
import { escapeHTML, sanitizeHTML } from './sanitize'

export interface BookFile {
  path: string
  content: string
}

export interface EpubOptions {
  title: string
  paper?: Paper
  readingFont?: string
  language?: string
  identifier?: string
  modified?: Date
}

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8"?>'

function toXhtml(html: string): string {
  const doc = new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, 'text/html')
  return new XMLSerializer()
    .serializeToString(doc.body)
    .replace(/^<body[^>]*>/, '')
    .replace(/<\/body>$/, '')
    .replace(/&nbsp;/g, '&#160;')
}

function page(title: string, body: string, language: string): string {
  const lang = escapeHTML(language)
  return `${XML_HEAD}
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}">
<head><meta charset="utf-8"/><title>${escapeHTML(title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>${body}</body>
</html>
`
}

export function buildEpub(chapters: BookChapter[], options: EpubOptions): BookFile[] {
  const paper = options.paper ?? getPaper(null)
  const language = options.language ?? 'en'
  const modified = (options.modified ?? new Date()).toISOString().replace(/\.\d{3}Z$/, 'Z')
  const identifier = options.identifier ?? crypto.randomUUID()
  const parts = chapters.map((chapter, index) => {
    const { title, body } = chapterParts(chapter)
    const html = toXhtml(sanitizeHTML(parseMarkdown(body)))
    return {
      id: `chapter-${index + 1}`,
      file: `chapter-${index + 1}.xhtml`,
      title,
      html,
      remote: /<img[^>]+src="https?:/i.test(html)
    }
  })
  const book = parts.length > 1
  const vars = varsToStyle(
    paperVars(paper, 'light', {
      textSize: 18,
      lineLength: 'wide',
      fontStack: fontStack(options.readingFont ?? paper.readingFont)
    })
  )
  const manifest = [
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
    '<item id="style" href="style.css" media-type="text/css"/>',
    ...parts.map(
      (p) =>
        `<item id="${p.id}" href="${p.file}" media-type="application/xhtml+xml"${p.remote ? ' properties="remote-resources"' : ''}/>`
    )
  ]
  const spine = [...(book ? ['<itemref idref="nav"/>'] : []), ...parts.map((p) => `<itemref idref="${p.id}"/>`)]
  const contents = parts.map((p) => `<li><a href="${p.file}">${escapeHTML(p.title)}</a></li>`).join('')

  return [
    { path: 'mimetype', content: 'application/epub+zip' },
    {
      path: 'META-INF/container.xml',
      content: `${XML_HEAD}
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>
`
    },
    {
      path: 'OEBPS/content.opf',
      content: `${XML_HEAD}
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id" xml:lang="${escapeHTML(language)}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="book-id">urn:uuid:${escapeHTML(identifier)}</dc:identifier>
<dc:title>${escapeHTML(options.title)}</dc:title>
<dc:language>${escapeHTML(language)}</dc:language>
<meta property="dcterms:modified">${modified}</meta>
</metadata>
<manifest>
${manifest.join('\n')}
</manifest>
<spine>
${spine.join('\n')}
</spine>
</package>
`
    },
    {
      path: 'OEBPS/nav.xhtml',
      content: page(
        options.title,
        `<nav epub:type="toc" id="toc" class="pencilt-paper"><h1>Contents</h1><ol>${contents}</ol></nav>`,
        language
      )
    },
    { path: 'OEBPS/style.css', content: `${PAPER_CSS}\n.pencilt-paper { ${vars}; }\n` },
    ...parts.map((p) => ({
      path: `OEBPS/${p.file}`,
      content: page(
        p.title,
        `<article class="pencilt-paper"><h1>${escapeHTML(p.title)}</h1>${p.html}</article>`,
        language
      )
    }))
  ]
}
