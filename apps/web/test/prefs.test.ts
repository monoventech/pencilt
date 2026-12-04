import { expect, test } from 'bun:test'

const { sanitizePrefs } = await import('#lib/stores/prefs.svelte.ts')

const sea = {
  id: 'custom-sea',
  name: 'Sea',
  base: 'editorial',
  readingFont: 'Courier Prime',
  spacing: 'airy',
  paragraphs: 'indented',
  light: { canvas: '#f4f8fb', ink: '#14232f', accent: '#0a6c8f' },
  dark: { canvas: '#0d1820', ink: '#d9e6ee', accent: '#5cc2e6' }
}

test('saved custom papers come back after a reload and can be the current paper', () => {
  const prefs = sanitizePrefs({ paper: 'custom-sea', customPapers: [sea] })
  expect(prefs.paper).toBe('custom-sea')
  expect(prefs.customPapers).toEqual([sea])
})

test('broken custom papers are dropped and the paper falls back to the default', () => {
  const broken = { ...sea, light: { ...sea.light, ink: 'red;background:url(x)' } }
  const prefs = sanitizePrefs({ paper: 'custom-sea', customPapers: [broken, 'nonsense'] })
  expect(prefs.customPapers).toEqual([])
  expect(prefs.paper).toBe('editorial')
})

test('a custom paper saved twice is kept once', () => {
  expect(sanitizePrefs({ customPapers: [sea, sea] }).customPapers).toHaveLength(1)
})

test('PDF margins keep a valid choice and fall back to normal', () => {
  expect(sanitizePrefs({ pdfMargin: 'wide' }).pdfMargin).toBe('wide')
  expect(sanitizePrefs({ pdfMargin: 'huge' }).pdfMargin).toBe('normal')
})
