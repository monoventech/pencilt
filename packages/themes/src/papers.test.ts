import { describe, expect, test } from 'bun:test'
import { getPaper, isPaperId, oklchToHex, paperPdfConfig, PAPERS, paperVars } from './index'

describe('papers', () => {
  test('there are four papers with unique ids', () => {
    expect(PAPERS.map((p) => p.id)).toEqual(['editorial', 'technical', 'minimal', 'manuscript'])
  })

  test('unknown ids fall back to editorial', () => {
    expect(getPaper('nord').id).toBe('editorial')
    expect(getPaper(undefined).id).toBe('editorial')
    expect(isPaperId('nord')).toBe(false)
    expect(isPaperId('minimal')).toBe(true)
  })

  test('paperVars scales the text size by the paper factor', () => {
    const vars = paperVars(getPaper('technical'), 'light', {
      textSize: 20,
      lineLength: 'book',
      fontStack: 'serif'
    })
    expect(vars['--pp-size']).toBe('17px')
    expect(vars['--pp-measure']).toBe('64ch')
    expect(vars['--pp-check-icon']).toContain('data:image/svg+xml')
  })
})

describe('oklchToHex', () => {
  test('matches the brand hex values', () => {
    expect(oklchToHex('oklch(0.55 0.16 295)')).toBe('#7a59c3')
    expect(oklchToHex('oklch(0.205 0.010 265)')).toBe('#15171c')
  })

  test('leaves non-oklch values alone', () => {
    expect(oklchToHex('#ffffff')).toBe('#ffffff')
  })

  test('pdf config uses hex colours', () => {
    const config = paperPdfConfig(getPaper('editorial'))
    expect(config.colors.canvas).toMatch(/^#[0-9a-f]{6}$/)
    expect(config.font).toBe('Times')
  })
})
