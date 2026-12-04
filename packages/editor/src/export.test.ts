import { describe, expect, test } from 'bun:test'
import { exportBookToHTML, exportToHTML } from './export'

describe('HTML book export', () => {
  test('puts the book title, a linked contents list and each chapter in one page', () => {
    const html = exportBookToHTML(
      [
        { title: 'Untitled', markdown: '# Tide tables\n\nThe harbour keeps its own time.' },
        { title: 'Loose ends', markdown: 'Buy ink.' }
      ],
      { title: 'Field notes' }
    )
    expect(html).toContain('<title>Field notes</title>')
    expect(html).toContain('<a href="#chapter-1">Tide tables</a>')
    expect(html).toContain('<a href="#chapter-2">Loose ends</a>')
    expect(html).toContain('<section class="chapter" id="chapter-2">')
    expect(html.match(/Tide tables<\/h1>/g)).toHaveLength(1)
    expect(html).toContain('break-before: page')
  })

  test('single notes still export the same way', () => {
    const html = exportToHTML('# Hello\n\nWorld.', { title: 'Hello' })
    expect(html).toContain('<article class="pencilt-paper"')
    expect(html).not.toContain('class="chapter"')
  })
})
