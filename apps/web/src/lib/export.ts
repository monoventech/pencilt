import { currentPaper } from '#lib/paper.ts'
import { isCapacitor, isTauri } from '#lib/platform.ts'
import { exportLibrary, folderName, library } from '#lib/stores/library.svelte.ts'
import { getPrefs } from '#lib/stores/prefs.svelte.ts'
import { createZip } from '#lib/utils/zip.ts'
import {
  buildEpub,
  exportBookToHTML,
  exportBookToPDF,
  exportToHTML,
  exportToPDF,
  parseMarkdown,
  sanitizeHTML,
  type BookChapter
} from '@pencilt/editor'
import type { Document } from '@pencilt/storage'
import { paperVars, varsToStyle } from '@pencilt/themes'
import { fontStack } from '@pencilt/ui'

export type ExportKind = 'pdf' | 'html' | 'markdown' | 'image' | 'epub'
export type BookFormat = 'pdf' | 'epub' | 'html'

const TYPES: Record<ExportKind, { ext: string; mime: string; filter: string }> = {
  pdf: { ext: 'pdf', mime: 'application/pdf', filter: 'PDF' },
  html: { ext: 'html', mime: 'text/html', filter: 'HTML' },
  markdown: { ext: 'md', mime: 'text/markdown', filter: 'Markdown' },
  image: { ext: 'png', mime: 'image/png', filter: 'PNG image' },
  epub: { ext: 'epub', mime: 'application/epub+zip', filter: 'EPUB' }
}

function safeName(title: string): string {
  return title.replace(/[/\\:*?"<>|]/g, '-').trim() || 'Untitled'
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < buffer.length; i += 0x8000) binary += String.fromCharCode(...buffer.subarray(i, i + 0x8000))
  return btoa(binary)
}

type SaveTarget = { kind: 'path'; path: string } | { kind: 'download' } | { kind: 'share' }

async function chooseTarget(filename: string, filterName: string, ext: string): Promise<SaveTarget | null> {
  if (isTauri()) {
    const { save } = await import('@tauri-apps/plugin-dialog')
    const path = await save({ defaultPath: filename, filters: [{ name: filterName, extensions: [ext] }] })
    return path ? { kind: 'path', path } : null
  }
  return isCapacitor() ? { kind: 'share' } : { kind: 'download' }
}

async function writeTarget(target: SaveTarget, blob: Blob, filename: string): Promise<void> {
  if (target.kind === 'path') {
    const { writeFile } = await import('@tauri-apps/plugin-fs')
    await writeFile(target.path, new Uint8Array(await blob.arrayBuffer()))
    return
  }
  if (target.kind === 'share') {
    const { Filesystem, Directory } = await import('@capacitor/filesystem')
    const { Share } = await import('@capacitor/share')
    const written = await Filesystem.writeFile({
      path: filename,
      data: await blobToBase64(blob),
      directory: Directory.Cache
    })
    await Share.share({ title: filename, files: [written.uri] })
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function saveBlob(blob: Blob, filename: string, filterName: string, ext: string): Promise<boolean> {
  const target = await chooseTarget(filename, filterName, ext)
  if (!target) return false
  await writeTarget(target, blob, filename)
  return true
}

async function renderImage(note: Document): Promise<Blob> {
  const prefs = getPrefs()
  const paper = currentPaper()
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText = 'position:fixed;left:-100000px;top:0;pointer-events:none'
  const page = document.createElement('div')
  page.style.cssText = `width:1080px;padding:96px 120px 120px;background:${paper.light.canvas};box-sizing:border-box`
  const article = document.createElement('article')
  article.className = 'pencilt-paper'
  article.dataset.quote = paper.quote
  article.setAttribute(
    'style',
    varsToStyle(
      paperVars(paper, 'light', { textSize: 22, lineLength: 'wide', fontStack: fontStack(prefs.readingFont) })
    )
  )
  article.innerHTML = sanitizeHTML(parseMarkdown(note.content))
  page.append(article)
  host.append(page)
  document.body.append(host)
  try {
    await document.fonts.ready
    const { toBlob } = await import('html-to-image')
    const blob = await toBlob(page, { pixelRatio: 2, backgroundColor: paper.light.canvas, cacheBust: true })
    if (!blob) throw new Error('The image came out empty.')
    return blob
  } finally {
    host.remove()
  }
}

export async function exportNote(note: Document, kind: ExportKind, onBuilding?: () => () => void): Promise<boolean> {
  const prefs = getPrefs()
  const { ext, mime, filter } = TYPES[kind]
  const filename = `${safeName(note.title)}.${ext}`
  const target = await chooseTarget(filename, filter, ext)
  if (!target) return false
  const done = kind === 'pdf' || kind === 'image' ? onBuilding?.() : undefined
  try {
    let blob: Blob
    if (kind === 'pdf') {
      blob = await exportToPDF(note.content, {
        title: note.title,
        paper: currentPaper(),
        pageSize: prefs.pdfPageSize,
        margin: prefs.pdfMargin
      })
    } else if (kind === 'html') {
      const html = exportToHTML(note.content, {
        title: note.title,
        paper: currentPaper(),
        readingFont: prefs.readingFont,
        textSize: prefs.textSize,
        lineLength: prefs.lineLength
      })
      blob = new Blob([html], { type: mime })
    } else if (kind === 'markdown') {
      blob = new Blob([note.content], { type: mime })
    } else if (kind === 'epub') {
      blob = epubBlob([{ title: note.title, markdown: note.content }], note.title)
    } else {
      blob = await renderImage(note)
    }
    await writeTarget(target, blob, filename)
    return true
  } finally {
    done?.()
  }
}

function epubBlob(chapters: BookChapter[], title: string): Blob {
  const prefs = getPrefs()
  const files = buildEpub(chapters, {
    title,
    paper: currentPaper(),
    readingFont: prefs.readingFont,
    language: navigator.language || 'en'
  })
  return new Blob([createZip(files) as BlobPart], { type: TYPES.epub.mime })
}

export function bookChapters(folderId: string): BookChapter[] {
  return library.documents
    .filter((doc) => doc.folderId === folderId)
    .sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: 'base' }))
    .map((doc) => ({ title: doc.title, markdown: doc.content }))
}

export async function exportFolderBook(
  folderId: string,
  format: BookFormat,
  onBuilding?: () => () => void
): Promise<boolean> {
  const prefs = getPrefs()
  const title = folderName(folderId) ?? 'Notes'
  const chapters = bookChapters(folderId)
  if (chapters.length === 0) return false
  const { ext, mime, filter } = TYPES[format]
  const filename = `${safeName(title)}.${ext}`
  const target = await chooseTarget(filename, filter, ext)
  if (!target) return false
  const done = format === 'pdf' ? onBuilding?.() : undefined
  try {
    let blob: Blob
    if (format === 'pdf') {
      blob = await exportBookToPDF(chapters, {
        title,
        paper: currentPaper(),
        pageSize: prefs.pdfPageSize,
        margin: prefs.pdfMargin
      })
    } else if (format === 'epub') {
      blob = epubBlob(chapters, title)
    } else {
      const html = exportBookToHTML(chapters, {
        title,
        paper: currentPaper(),
        readingFont: prefs.readingFont,
        textSize: prefs.textSize,
        lineLength: prefs.lineLength
      })
      blob = new Blob([html], { type: mime })
    }
    await writeTarget(target, blob, filename)
    return true
  } finally {
    done?.()
  }
}

export async function exportAllNotes(): Promise<boolean> {
  const { documents } = await exportLibrary()
  const used = new Set<string>()
  const entries = documents.map((doc) => {
    const folder = folderName(doc.folderId)
    let path = `${folder ? `${safeName(folder)}/` : ''}${safeName(doc.title)}.md`
    for (let i = 2; used.has(path.toLowerCase()); i++) path = path.replace(/( \d+)?\.md$/, ` ${i}.md`)
    used.add(path.toLowerCase())
    return { path: `Pencilt/${path}`, content: doc.content }
  })
  const zip = createZip(entries)
  const stamp = new Date().toISOString().slice(0, 10)
  return saveBlob(new Blob([zip as BlobPart], { type: 'application/zip' }), `Pencilt notes ${stamp}.zip`, 'Zip', 'zip')
}

export function noteCount(): number {
  return library.documents.length
}
