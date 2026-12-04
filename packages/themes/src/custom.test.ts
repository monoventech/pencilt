import { describe, expect, test } from 'bun:test'
import {
  customPaper,
  isCustomPaperId,
  newCustomPaper,
  paperPdfConfig,
  resolvePaper,
  sanitizeCustomPaper,
  type CustomPaper
} from './index'

const FONTS = ['Newsreader', 'Courier Prime', 'Hanken Grotesk']

const spec: CustomPaper = {
  id: 'custom-sea',
  name: 'Sea',
  base: 'editorial',
  readingFont: 'Courier Prime',
  spacing: 'airy',
  paragraphs: 'indented',
  light: { canvas: '#f4f8fb', ink: '#14232f', accent: '#0a6c8f' },
  dark: { canvas: '#0d1820', ink: '#d9e6ee', accent: '#5cc2e6' }
}

describe('custom papers', () => {
  test('build a full paper from their base, with the chosen font, spacing and colours', () => {
    const paper = customPaper(spec)
    expect(paper.id).toBe('custom-sea')
    expect(paper.name).toBe('Sea')
    expect(paper.readingFont).toBe('Courier Prime')
    expect(paper.lineHeight).toBeGreaterThan(resolvePaper('editorial').lineHeight)
    expect(paper.paragraphIndent).toBeGreaterThan(0)
    expect(paper.paragraphSpacing).toBe(0)
    expect(paper.light.canvas).toBe('#f4f8fb')
    expect(paper.dark.link).toBe('#5cc2e6')
    expect(paper.titleScale).toBe(resolvePaper('editorial').titleScale)
  })

  test('mix marks, rules and code backgrounds between the text and page colours', () => {
    const { light } = customPaper(spec)
    for (const color of [light.mark, light.rule, light.codeBg]) expect(color).toMatch(/^#[0-9a-f]{6}$/)
    expect(light.rule).not.toBe(light.canvas)
    expect(light.rule).not.toBe(light.ink)
  })

  test('export to PDF with their own colours', () => {
    const config = paperPdfConfig(customPaper(spec))
    expect(config.colors.canvas).toBe('#f4f8fb')
    expect(config.colors.link).toBe('#0a6c8f')
  })

  test('start from a built-in paper with its colours and font', () => {
    const fresh = newCustomPaper('manuscript', 'custom-new', 'My manuscript')
    expect(fresh.base).toBe('manuscript')
    expect(fresh.paragraphs).toBe('indented')
    expect(fresh.light.canvas).toMatch(/^#[0-9a-f]{6}$/)
    expect(customPaper(fresh).readingFont).toBe(resolvePaper('manuscript').readingFont)
  })

  test('are found by id, and an unknown one falls back to the default paper', () => {
    expect(resolvePaper('custom-sea', [spec]).name).toBe('Sea')
    expect(resolvePaper('custom-gone', [spec]).id).toBe('editorial')
    expect(resolvePaper('technical', [spec]).id).toBe('technical')
  })

  test('reject unsafe colours, unknown fonts and unknown base papers', () => {
    expect(sanitizeCustomPaper(spec, FONTS)).toEqual(spec)
    expect(sanitizeCustomPaper({ ...spec, light: { ...spec.light, ink: 'red;background:url(x)' } }, FONTS)).toBeNull()
    expect(sanitizeCustomPaper({ ...spec, readingFont: 'Comic Sans' }, FONTS)).toBeNull()
    expect(sanitizeCustomPaper({ ...spec, base: 'neon' }, FONTS)).toBeNull()
    expect(sanitizeCustomPaper({ ...spec, id: 'sea' }, FONTS)).toBeNull()
    expect(sanitizeCustomPaper({ ...spec, name: '   ' }, FONTS)?.name).toBe('My paper')
  })

  test('have ids that cannot be confused with built-in papers', () => {
    expect(isCustomPaperId('custom-sea')).toBe(true)
    expect(isCustomPaperId('editorial')).toBe(false)
    expect(isCustomPaperId('custom-../x')).toBe(false)
  })
})
