import { describe, expect, test } from 'bun:test'
import { chapterParts } from './book'
import { buildEpub } from './epub'

const modified = new Date('2026-11-18T09:30:15.250Z')

function file(files: { path: string; content: string }[], path: string): string {
  const found = files.find((f) => f.path === path)
  if (!found) throw new Error(`Missing ${path}`)
  return found.content
}

describe('EPUB export', () => {
  test('lays out the files an e-reader expects, with the mimetype first', () => {
    const files = buildEpub([{ title: 'Draft', markdown: 'Hello.' }], { title: 'Draft', modified, identifier: 'id-1' })
    expect(files[0]).toEqual({ path: 'mimetype', content: 'application/epub+zip' })
    expect(files.map((f) => f.path)).toEqual([
      'mimetype',
      'META-INF/container.xml',
      'OEBPS/content.opf',
      'OEBPS/nav.xhtml',
      'OEBPS/style.css',
      'OEBPS/chapter-1.xhtml'
    ])
    const opf = file(files, 'OEBPS/content.opf')
    expect(opf).toContain('<dc:identifier id="book-id">urn:uuid:id-1</dc:identifier>')
    expect(opf).toContain('<meta property="dcterms:modified">2026-11-18T09:30:15Z</meta>')
    expect(opf).toContain('<itemref idref="chapter-1"/>')
  })

  test('writes chapters as well-formed XHTML', () => {
    const markdown = 'Line one  \nline two\n\n---\n\n- [x] done\n\nA&nbsp;gap ![pic](data:image/png;base64,AAAA)'
    const chapter = file(
      buildEpub([{ title: 'Marks', markdown }], { title: 'Marks', modified }),
      'OEBPS/chapter-1.xhtml'
    )
    expect(chapter).toMatch(/<br\s*\/>/)
    expect(chapter).toMatch(/<hr\s*\/>/)
    expect(chapter).toMatch(/<input[^>]*\/>/)
    expect(chapter).toMatch(/<img[^>]*\/>/)
    expect(chapter).not.toContain('&nbsp;')
    expect(chapter.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true)
  })

  test("uses a note's first heading as its chapter title without repeating it", () => {
    expect(chapterParts({ title: 'Untitled', markdown: '# Tide tables\n\nThe harbour keeps its own time.' })).toEqual({
      title: 'Tide tables',
      body: '\nThe harbour keeps its own time.'
    })
    expect(chapterParts({ title: 'Loose ends', markdown: 'Buy ink.' })).toEqual({
      title: 'Loose ends',
      body: 'Buy ink.'
    })
  })

  test('lists every chapter in the contents, in order', () => {
    const files = buildEpub(
      [
        { title: 'One', markdown: '# First\n\nA.' },
        { title: 'Two', markdown: 'B.' }
      ],
      { title: 'Field notes', modified }
    )
    const nav = file(files, 'OEBPS/nav.xhtml')
    expect(nav.indexOf('>First<')).toBeLessThan(nav.indexOf('>Two<'))
    expect(file(files, 'OEBPS/content.opf')).toContain('<itemref idref="nav"/>')
    expect(file(files, 'OEBPS/chapter-2.xhtml')).toContain('<h1>Two</h1>')
  })

  test('escapes titles so the book stays valid XML', () => {
    const files = buildEpub([{ title: 'Fish & <chips>', markdown: 'Salt.' }], { title: 'Fish & <chips>', modified })
    expect(file(files, 'OEBPS/content.opf')).toContain('<dc:title>Fish &amp; &lt;chips&gt;</dc:title>')
    expect(file(files, 'OEBPS/chapter-1.xhtml')).toContain('<h1>Fish &amp; &lt;chips&gt;</h1>')
  })

  test('declares chapters that load images from the web', () => {
    const files = buildEpub([{ title: 'Web', markdown: '![tide](https://example.com/tide.png)' }], {
      title: 'Web',
      modified
    })
    expect(file(files, 'OEBPS/content.opf')).toMatch(/id="chapter-1"[^>]*properties="remote-resources"/)
  })
})
