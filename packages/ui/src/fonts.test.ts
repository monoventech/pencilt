import { PAPERS } from '@pencilt/themes'
import { describe, expect, test } from 'bun:test'
import { findFont, fontStack, googleFontsHref, READING_FONTS, WRITING_FONTS } from './fonts'

describe('font registry', () => {
  test('offers at least fifteen fonts across reading and writing', () => {
    const families = new Set([...READING_FONTS, ...WRITING_FONTS].map((f) => f.family))
    expect(families.size).toBeGreaterThanOrEqual(15)
  })

  test('the three Monoven faces are bundled for offline use', () => {
    expect(findFont('Newsreader')?.bundled).toBe(true)
    expect(findFont('Hanken Grotesk')?.bundled).toBe(true)
    expect(findFont('JetBrains Mono')?.bundled).toBe(true)
    expect(findFont('Lora')?.bundled).toBe(false)
  })

  test('bundled stacks lead with the variable font name', () => {
    expect(fontStack('Newsreader')).toStartWith("'Newsreader Variable'")
    expect(fontStack('Unknown Face', 'writing')).toContain('monospace')
  })

  test('every paper reads in a font the reading picker offers', () => {
    const reading = READING_FONTS.map((f) => f.family)
    for (const paper of PAPERS) expect(reading).toContain(paper.readingFont)
  })

  test('google fonts urls encode spaces as plus signs', () => {
    expect(googleFontsHref('Source Serif 4')).toContain('family=Source+Serif+4')
  })
})
