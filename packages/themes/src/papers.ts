export type PaperId = 'editorial' | 'technical' | 'minimal' | 'manuscript'
export type CustomPaperId = `custom-${string}`
export type PaperRef = PaperId | CustomPaperId
export type ColorMode = 'light' | 'dark'

export interface PaperColors {
  canvas: string
  ink: string
  mark: string
  rule: string
  codeBg: string
  link: string
  accent: string
  check: string
}

export interface Paper {
  id: PaperRef
  name: string
  blurb: string
  readingFont: string
  sample: 'serif' | 'sans' | 'mono'
  sizeFactor: number
  lineHeight: number
  titleScale: number
  h2Scale: number
  h3Scale: number
  quoteScale: number
  titleWeight: number
  headingWeight: number
  paragraphSpacing: number
  paragraphIndent: number
  bullet: string
  quote: 'mark' | 'rule' | 'indent'
  pdfFont: 'Times' | 'Helvetica' | 'Courier'
  light: PaperColors
  dark: PaperColors
}

const violetLight = 'oklch(0.55 0.16 295)'
const violetDark = 'oklch(0.71 0.135 298)'
const checkLight = 'oklch(0.99 0.004 265)'
const checkDark = 'oklch(0.185 0.01 265)'

const graphiteDark: PaperColors = {
  canvas: 'oklch(0.185 0.007 265)',
  ink: 'oklch(0.9 0.01 80)',
  mark: 'oklch(0.68 0.01 265)',
  rule: 'oklch(0.29 0.008 265)',
  codeBg: 'oklch(0.245 0.007 265)',
  link: violetDark,
  accent: violetDark,
  check: checkDark
}

export const PAPERS: Paper[] = [
  {
    id: 'editorial',
    name: 'Editorial',
    blurb: 'A warm page, a serif voice.',
    readingFont: 'Newsreader',
    sample: 'serif',
    sizeFactor: 1,
    lineHeight: 1.65,
    titleScale: 2.3,
    h2Scale: 1.35,
    h3Scale: 1.15,
    quoteScale: 1.2,
    titleWeight: 500,
    headingWeight: 600,
    paragraphSpacing: 1,
    paragraphIndent: 0,
    bullet: '–',
    quote: 'mark',
    pdfFont: 'Times',
    light: {
      canvas: 'oklch(0.975 0.014 80)',
      ink: 'oklch(0.25 0.012 60)',
      mark: 'oklch(0.5 0.014 60)',
      rule: 'oklch(0.88 0.014 80)',
      codeBg: 'oklch(0.94 0.014 80)',
      link: violetLight,
      accent: violetLight,
      check: checkLight
    },
    dark: graphiteDark
  },
  {
    id: 'technical',
    name: 'Technical',
    blurb: 'Dense, for specs and docs.',
    readingFont: 'Hanken Grotesk',
    sample: 'sans',
    sizeFactor: 0.85,
    lineHeight: 1.6,
    titleScale: 2,
    h2Scale: 1.4,
    h3Scale: 1.15,
    quoteScale: 1,
    titleWeight: 650,
    headingWeight: 600,
    paragraphSpacing: 0.85,
    paragraphIndent: 0,
    bullet: '•',
    quote: 'rule',
    pdfFont: 'Helvetica',
    light: {
      canvas: 'oklch(0.985 0.004 250)',
      ink: 'oklch(0.22 0.012 260)',
      mark: 'oklch(0.5 0.012 260)',
      rule: 'oklch(0.9 0.006 260)',
      codeBg: 'oklch(0.955 0.006 260)',
      link: violetLight,
      accent: violetLight,
      check: checkLight
    },
    dark: { ...graphiteDark, ink: 'oklch(0.92 0.006 265)' }
  },
  {
    id: 'minimal',
    name: 'Minimal',
    blurb: 'Black on white, nothing else.',
    readingFont: 'Newsreader',
    sample: 'serif',
    sizeFactor: 0.95,
    lineHeight: 1.7,
    titleScale: 2,
    h2Scale: 1.3,
    h3Scale: 1.1,
    quoteScale: 1.1,
    titleWeight: 400,
    headingWeight: 500,
    paragraphSpacing: 1,
    paragraphIndent: 0,
    bullet: '–',
    quote: 'mark',
    pdfFont: 'Times',
    light: {
      canvas: 'oklch(0.99 0.002 90)',
      ink: 'oklch(0.2 0 0)',
      mark: 'oklch(0.48 0 0)',
      rule: 'oklch(0.88 0 0)',
      codeBg: 'oklch(0.955 0 0)',
      link: 'oklch(0.2 0 0)',
      accent: 'oklch(0.2 0 0)',
      check: 'oklch(0.99 0.002 90)'
    },
    dark: {
      canvas: 'oklch(0.18 0.003 265)',
      ink: 'oklch(0.93 0 0)',
      mark: 'oklch(0.66 0 0)',
      rule: 'oklch(0.3 0 0)',
      codeBg: 'oklch(0.24 0 0)',
      link: 'oklch(0.93 0 0)',
      accent: 'oklch(0.93 0 0)',
      check: 'oklch(0.18 0.003 265)'
    }
  },
  {
    id: 'manuscript',
    name: 'Manuscript',
    blurb: 'Double spaced, for editors.',
    readingFont: 'Courier Prime',
    sample: 'mono',
    sizeFactor: 0.85,
    lineHeight: 2,
    titleScale: 1.25,
    h2Scale: 1.1,
    h3Scale: 1,
    quoteScale: 1,
    titleWeight: 700,
    headingWeight: 700,
    paragraphSpacing: 0,
    paragraphIndent: 2,
    bullet: '–',
    quote: 'indent',
    pdfFont: 'Courier',
    light: {
      canvas: 'oklch(0.97 0.01 85)',
      ink: 'oklch(0.25 0.01 60)',
      mark: 'oklch(0.5 0.012 60)',
      rule: 'oklch(0.87 0.012 80)',
      codeBg: 'oklch(0.935 0.012 80)',
      link: 'oklch(0.25 0.01 60)',
      accent: 'oklch(0.25 0.01 60)',
      check: 'oklch(0.97 0.01 85)'
    },
    dark: {
      canvas: 'oklch(0.19 0.006 70)',
      ink: 'oklch(0.9 0.01 80)',
      mark: 'oklch(0.66 0.01 75)',
      rule: 'oklch(0.3 0.008 70)',
      codeBg: 'oklch(0.25 0.008 70)',
      link: 'oklch(0.9 0.01 80)',
      accent: 'oklch(0.9 0.01 80)',
      check: 'oklch(0.19 0.006 70)'
    }
  }
]

export const DEFAULT_PAPER_ID: PaperId = 'editorial'

export function isPaperId(value: unknown): value is PaperId {
  return typeof value === 'string' && PAPERS.some((p) => p.id === value)
}

export function getPaper(id: string | null | undefined): Paper {
  return PAPERS.find((p) => p.id === id) ?? (PAPERS[0] as Paper)
}

export type LineLength = 'narrow' | 'book' | 'wide'

export const LINE_LENGTHS: Record<LineLength, string> = {
  narrow: '54ch',
  book: '64ch',
  wide: '80ch'
}
