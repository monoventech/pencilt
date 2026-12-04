import { describe, expect, test } from 'bun:test'
import { getExcerpt, getOutline, getReadingStats, getTitle, parseMarkdown } from './markdown'
import { sanitizeHTML } from './sanitize'
import { linePrefix } from './writing'

const note = `# On writing slowly

Most of what I write starts as a mess in a plain file. That is the point.

## Three rules I keep

- Write the ugly draft first, in one sitting.
- [x] Cut the first paragraph.
- [ ] Find a better title.

> The page is patient.

| Draft | Words |
| --- | ---: |
| On writing slowly | 418 |
`

describe('markdown helpers', () => {
  test('outline lists headings with their anchor ids', () => {
    expect(getOutline(note)).toEqual([
      { id: 'on-writing-slowly', text: 'On writing slowly', level: 1 },
      { id: 'three-rules-i-keep', text: 'Three rules I keep', level: 2 }
    ])
  })

  test('reading stats ignore markdown marks', () => {
    const stats = getReadingStats('# Title\n\nOne two **three**.')
    expect(stats.words).toBe(4)
    expect(stats.minutes).toBe(1)
    expect(getReadingStats('').minutes).toBe(0)
  })

  test('title comes from a leading h1 only', () => {
    expect(getTitle(note)).toBe('On writing slowly')
    expect(getTitle('Intro\n\n# Later heading')).toBeNull()
  })

  test('excerpt skips headings and strips marks', () => {
    expect(getExcerpt(note, 40)).toBe('Most of what I write starts as a mess…')
  })

  test('tables are wrapped so they can scroll on small screens', () => {
    const html = sanitizeHTML(parseMarkdown(note))
    expect(html).toContain('<div class="table-wrap"><table>')
    expect(html).toContain('task-list-item-checkbox')
  })
})

describe('hanging marks', () => {
  test('headings hang their hashes and space', () => {
    expect(linePrefix('## Three rules')).toMatchObject({ headingLevel: 2, hang: 3 })
  })

  test('nested bullets keep their indent and hang the marker', () => {
    expect(linePrefix('  - nested')).toMatchObject({ hang: 4, indent: 2 })
  })

  test('done tasks are flagged', () => {
    expect(linePrefix('- [x] Cut it')).toMatchObject({ hang: 6, taskDone: true })
  })

  test('quotes hang their marker', () => {
    expect(linePrefix('> The page')).toMatchObject({ hang: 2, quote: true })
  })

  test('plain prose has no prefix', () => {
    expect(linePrefix('Just words.')).toBeNull()
  })
})
