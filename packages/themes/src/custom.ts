import { oklchToHex } from './color'
import { getPaper, isPaperId, type CustomPaperId, type Paper, type PaperColors, type PaperId } from './papers'

export interface CustomColors {
  canvas: string
  ink: string
  accent: string
}

export interface CustomPaper {
  id: CustomPaperId
  name: string
  base: PaperId
  readingFont: string
  spacing: 'snug' | 'normal' | 'airy'
  paragraphs: 'spaced' | 'indented'
  light: CustomColors
  dark: CustomColors
}

const HEX = /^#[0-9a-f]{6}$/i
const SPACING = { snug: -0.15, normal: 0, airy: 0.2 } as const

export function isCustomPaperId(value: unknown): value is CustomPaperId {
  return typeof value === 'string' && /^custom-[a-z0-9]{1,36}$/i.test(value)
}

function rgb(hex: string): number[] {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function mix(from: string, to: string, amount: number): string {
  const target = rgb(to)
  const channels = rgb(from).map((v, i) => Math.round(v + ((target[i] ?? v) - v) * amount))
  return `#${channels.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

function paperColors(custom: CustomColors): PaperColors {
  return {
    canvas: custom.canvas,
    ink: custom.ink,
    mark: mix(custom.ink, custom.canvas, 0.45),
    rule: mix(custom.ink, custom.canvas, 0.85),
    codeBg: mix(custom.ink, custom.canvas, 0.93),
    link: custom.accent,
    accent: custom.accent,
    check: custom.canvas
  }
}

export function customPaper(spec: CustomPaper): Paper {
  const base = getPaper(spec.base)
  const indented = spec.paragraphs === 'indented'
  return {
    ...base,
    id: spec.id,
    name: spec.name,
    blurb: `Your paper, based on ${base.name}.`,
    readingFont: spec.readingFont,
    lineHeight: Math.round((base.lineHeight + SPACING[spec.spacing]) * 100) / 100,
    paragraphSpacing: indented ? 0 : base.paragraphSpacing || 1,
    paragraphIndent: indented ? base.paragraphIndent || 2 : 0,
    light: paperColors(spec.light),
    dark: paperColors(spec.dark)
  }
}

export function newCustomPaper(base: PaperId, id: CustomPaperId, name: string): CustomPaper {
  const paper = getPaper(base)
  const pick = (c: PaperColors): CustomColors => ({
    canvas: oklchToHex(c.canvas),
    ink: oklchToHex(c.ink),
    accent: oklchToHex(c.accent)
  })
  return {
    id,
    name,
    base,
    readingFont: paper.readingFont,
    spacing: 'normal',
    paragraphs: paper.paragraphIndent > 0 ? 'indented' : 'spaced',
    light: pick(paper.light),
    dark: pick(paper.dark)
  }
}

export function resolvePaper(ref: string | null | undefined, custom: readonly CustomPaper[] = []): Paper {
  const spec = isCustomPaperId(ref) ? custom.find((p) => p.id === ref) : undefined
  return spec ? customPaper(spec) : getPaper(ref)
}

function sanitizeColors(input: unknown): CustomColors | null {
  if (!input || typeof input !== 'object') return null
  const { canvas, ink, accent } = input as Record<string, unknown>
  if (![canvas, ink, accent].every((c) => typeof c === 'string' && HEX.test(c))) return null
  return { canvas: canvas as string, ink: ink as string, accent: accent as string }
}

export function sanitizeCustomPaper(input: unknown, fonts: readonly string[]): CustomPaper | null {
  if (!input || typeof input !== 'object') return null
  const value = input as Record<string, unknown>
  const light = sanitizeColors(value.light)
  const dark = sanitizeColors(value.dark)
  const font = value.readingFont
  if (!isCustomPaperId(value.id) || !isPaperId(value.base) || !light || !dark) return null
  if (typeof font !== 'string' || !fonts.includes(font)) return null
  const name = typeof value.name === 'string' ? value.name.trim().slice(0, 40) : ''
  return {
    id: value.id,
    name: name || 'My paper',
    base: value.base,
    readingFont: font,
    spacing: value.spacing === 'snug' || value.spacing === 'airy' ? value.spacing : 'normal',
    paragraphs: value.paragraphs === 'indented' ? 'indented' : 'spaced',
    light,
    dark
  }
}
