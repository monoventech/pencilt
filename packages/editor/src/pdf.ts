import { getPaper, paperPdfConfig, type Paper, type PaperPdfConfig } from '@pencilt/themes'
import { chapterParts, type BookChapter } from './book'
import { parseMarkdown } from './markdown'
import { sanitizeHTML } from './sanitize'

export interface PdfExportOptions {
  title?: string
  paperId?: string
  paper?: Paper
  pageSize?: 'a4' | 'letter'
  margin?: 'narrow' | 'normal' | 'wide'
}

interface PdfNode {
  headlineLevel?: number
  stack?: PdfContent[]
  table?: { body?: unknown[][]; dontBreakRows?: boolean; headerRows?: number }
  layout?: string
  startPosition?: { verticalRatio?: number }
  [key: string]: unknown
}
type PdfContent = PdfNode | PdfContent[]

interface PdfStream {
  on(event: 'data', cb: (chunk: Uint8Array) => void): void
  on(event: 'end', cb: () => void): void
  on(event: 'error', cb: (err: Error) => void): void
  end(): void
}

interface PdfMakeApi {
  addFontContainer(container: unknown): void
  createPdf(
    docDef: Record<string, unknown>,
    tableLayouts?: Record<string, unknown>
  ): { getStream(): Promise<PdfStream> }
}

type HtmlToPdfmake = (html: string, options?: Record<string, unknown>) => PdfContent

let cached: { pdfMake: PdfMakeApi; htmlToPdfmake: HtmlToPdfmake } | null = null

async function loadPdfMake(): Promise<{ pdfMake: PdfMakeApi; htmlToPdfmake: HtmlToPdfmake }> {
  if (cached) return cached
  const [pdfMakeModule, htmlModule, helvetica, courier, times] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('html-to-pdfmake'),
    import('pdfmake/build/standard-fonts/Helvetica.js'),
    import('pdfmake/build/standard-fonts/Courier.js'),
    import('pdfmake/build/standard-fonts/Times.js')
  ])
  const pdfMake = (pdfMakeModule.default ?? pdfMakeModule) as unknown as PdfMakeApi
  for (const font of [helvetica, courier, times]) pdfMake.addFontContainer(font.default ?? font)
  const htmlToPdfmake = (htmlModule.default ?? htmlModule) as unknown as HtmlToPdfmake
  cached = { pdfMake, htmlToPdfmake }
  return cached
}

export function replaceBoxDrawing(text: string): string {
  return text.replace(/[─-╿]/g, (ch) => {
    const code = ch.charCodeAt(0)
    if ([0x2500, 0x2501, 0x2504, 0x2505, 0x2508, 0x2509, 0x254c, 0x254d].includes(code)) return '-'
    if (code === 0x2550) return '='
    if ([0x2502, 0x2503, 0x2506, 0x2507, 0x250a, 0x250b, 0x254e, 0x254f, 0x2551].includes(code)) return '|'
    return '+'
  })
}

function prepareHtml(html: string, config: PaperPdfConfig): string {
  const el = document.createElement('div')
  el.innerHTML = html
  el.querySelectorAll('input[type="checkbox"]').forEach((box) => {
    box.replaceWith(document.createTextNode((box as HTMLInputElement).checked ? '[x] ' : '[ ] '))
  })
  el.querySelectorAll('.table-wrap').forEach((wrap) => wrap.replaceWith(...Array.from(wrap.childNodes)))
  el.querySelectorAll('pre').forEach((pre) => {
    pre.setAttribute('style', `background-color:${config.colors.codeBg}`)
  })
  el.querySelectorAll('code').forEach((code) => {
    if (!code.closest('pre')) code.setAttribute('style', `background-color:${config.colors.codeBg}`)
  })
  el.querySelectorAll('.footnotes-sep').forEach((sep) => sep.remove())
  return el.innerHTML
}

const MARGINS = { narrow: 40, normal: 64, wide: 90 } as const

interface PdfLayout {
  paper: Paper
  config: PaperPdfConfig
  pageSize: string
  pageWidth: number
  pageHeight: number
  margin: number
  defaultStyles: Record<string, unknown>
}

function pdfLayout(options: PdfExportOptions): PdfLayout {
  const paper = options.paper ?? getPaper(options.paperId)
  const config = paperPdfConfig(paper)
  const pageSize = (options.pageSize ?? 'a4').toUpperCase()
  const pageWidth = pageSize === 'LETTER' ? 612 : 595.28
  const pageHeight = pageSize === 'LETTER' ? 792 : 841.89
  const margin = MARGINS[options.margin ?? 'normal']
  const contentWidth = pageWidth - margin * 2
  const { colors } = config

  const defaultStyles = {
    h1: { fontSize: config.titleSize, bold: paper.titleWeight >= 600, marginBottom: 10 },
    h2: { fontSize: config.h2Size, bold: true, marginTop: 18, marginBottom: 6 },
    h3: { fontSize: config.h3Size, bold: true, marginTop: 14, marginBottom: 4 },
    h4: { fontSize: config.fontSize, bold: true, marginTop: 12, marginBottom: 4 },
    h5: { fontSize: config.fontSize, bold: true, marginTop: 10, marginBottom: 4 },
    h6: { fontSize: config.fontSize, bold: true, marginTop: 10, marginBottom: 4, color: colors.mark },
    p: { marginBottom: config.paragraphSpacing },
    a: { color: colors.link, decoration: 'underline' },
    blockquote: { italics: paper.quote === 'mark', fontSize: config.quoteSize, marginLeft: 14 },
    code: { font: config.monoFont, fontSize: config.fontSize * 0.85 },
    pre: { font: config.monoFont, fontSize: config.fontSize * 0.82, marginBottom: config.paragraphSpacing },
    th: { bold: true, fontSize: config.fontSize * 0.8, color: colors.mark, font: 'Helvetica' },
    td: { fontSize: config.fontSize * 0.9, font: 'Helvetica' },
    ul: { marginBottom: config.paragraphSpacing },
    ol: { marginBottom: config.paragraphSpacing },
    img: { fit: [Math.round(contentWidth), 600] }
  }

  return { paper, config, pageSize, pageWidth, pageHeight, margin, defaultStyles }
}

function pdfContent(markdown: string, layout: PdfLayout, htmlToPdfmake: HtmlToPdfmake): PdfContent[] {
  const html = prepareHtml(sanitizeHTML(parseMarkdown(replaceBoxDrawing(markdown))), layout.config)
  const content = htmlToPdfmake(html, { removeExtraBlanks: true, defaultStyles: layout.defaultStyles })
  const nodes = Array.isArray(content) ? content : [content]

  function walk(nodes: PdfContent[]): void {
    for (const node of nodes) {
      if (Array.isArray(node)) {
        walk(node)
        continue
      }
      if (node?.stack) walk(node.stack)
      if (node?.table) {
        const rows = node.table.body?.length ?? 0
        node.table.dontBreakRows = rows <= 20
        if (!node.table.headerRows) node.table.headerRows = 1
        if (!node.layout) node.layout = 'paperTable'
      }
    }
  }
  walk(nodes)
  return nodes
}

function pdfDocument(
  content: PdfContent[],
  layout: PdfLayout,
  title: string
): { docDef: Record<string, unknown>; tableLayouts: Record<string, unknown> } {
  const { config, pageSize, pageWidth, pageHeight, margin } = layout
  const { colors } = config
  const tableLayouts = {
    paperTable: {
      hLineWidth: (i: number, node: { table: { body: unknown[] } }) =>
        i === 0 || i === node.table.body.length ? 0 : 0.5,
      vLineWidth: () => 0,
      hLineColor: () => colors.rule,
      paddingLeft: (i: number) => (i === 0 ? 0 : 8),
      paddingRight: () => 8,
      paddingTop: () => 6,
      paddingBottom: () => 6
    }
  }

  return {
    docDef: {
      content,
      defaultStyle: { font: config.font, fontSize: config.fontSize, lineHeight: config.lineHeight, color: colors.ink },
      pageSize,
      pageMargins: [margin, margin, margin, margin],
      background: () => ({
        canvas: [{ type: 'rect', x: 0, y: 0, w: pageWidth, h: pageHeight, color: colors.canvas }]
      }),
      pageBreakBefore: (current: PdfNode, followingOnPage: PdfNode[]) => {
        if (current.headlineLevel) {
          if (followingOnPage.length <= 1) return true
          if ((current.startPosition?.verticalRatio ?? 0) > 0.85) return true
        }
        return Boolean(current.table && (current.startPosition?.verticalRatio ?? 0) > 0.75)
      },
      footer: (page: number, pages: number) => ({
        text: `${page} / ${pages}`,
        alignment: 'center',
        fontSize: 8,
        color: colors.mark,
        margin: [0, 24, 0, 0]
      }),
      info: { title, creator: 'Pencilt' }
    },
    tableLayouts
  }
}

function buildDocDefinition(
  markdown: string,
  options: PdfExportOptions,
  htmlToPdfmake: HtmlToPdfmake
): { docDef: Record<string, unknown>; tableLayouts: Record<string, unknown> } {
  const layout = pdfLayout(options)
  return pdfDocument(pdfContent(markdown, layout, htmlToPdfmake), layout, options.title ?? 'Untitled')
}

function buildBookDefinition(
  chapters: BookChapter[],
  options: PdfExportOptions & { title: string },
  htmlToPdfmake: HtmlToPdfmake
): { docDef: Record<string, unknown>; tableLayouts: Record<string, unknown> } {
  const layout = pdfLayout(options)
  const { config, paper, pageHeight } = layout
  const heading = { fontSize: config.titleSize, bold: paper.titleWeight >= 600, marginBottom: 10 }
  const content: PdfContent[] = [
    {
      text: options.title,
      ...heading,
      fontSize: config.titleSize * 1.3,
      alignment: 'center',
      margin: [0, pageHeight * 0.28, 0, 0]
    },
    {
      toc: { title: { text: 'Contents', fontSize: config.h2Size, bold: true, marginBottom: 14 } },
      pageBreak: 'before'
    },
    ...chapters.flatMap((chapter): PdfContent[] => {
      const { title, body } = chapterParts(chapter)
      return [
        { text: title, ...heading, tocItem: true, pageBreak: 'before' },
        ...pdfContent(body, layout, htmlToPdfmake)
      ]
    })
  ]
  return pdfDocument(content, layout, options.title)
}

function streamToBlob(stream: PdfStream): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    const chunks: Uint8Array<ArrayBuffer>[] = []
    const timeout = setTimeout(() => reject(new Error('The PDF took too long to build.')), 30_000)
    stream.on('data', (chunk) => {
      chunks.push(chunk.slice())
    })
    stream.on('end', () => {
      clearTimeout(timeout)
      resolve(new Blob(chunks, { type: 'application/pdf' }))
    })
    stream.on('error', (err) => {
      clearTimeout(timeout)
      reject(err)
    })
    stream.end()
  })
}

async function renderPdf(
  pdfMake: PdfMakeApi,
  docDef: Record<string, unknown>,
  tableLayouts: Record<string, unknown>
): Promise<Blob> {
  const pdf = pdfMake.createPdf(docDef, tableLayouts)
  const stream = await Promise.race([
    pdf.getStream(),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('The PDF took too long to build.')), 30_000))
  ])
  return streamToBlob(stream)
}

export async function exportToPDF(markdown: string, options: PdfExportOptions = {}): Promise<Blob> {
  const { pdfMake, htmlToPdfmake } = await loadPdfMake()
  const { docDef, tableLayouts } = buildDocDefinition(markdown, options, htmlToPdfmake)
  return renderPdf(pdfMake, docDef, tableLayouts)
}

export async function exportBookToPDF(
  chapters: BookChapter[],
  options: PdfExportOptions & { title: string }
): Promise<Blob> {
  const { pdfMake, htmlToPdfmake } = await loadPdfMake()
  const { docDef, tableLayouts } = buildBookDefinition(chapters, options, htmlToPdfmake)
  return renderPdf(pdfMake, docDef, tableLayouts)
}
