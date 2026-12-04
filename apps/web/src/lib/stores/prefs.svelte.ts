import { isCapacitor, isTauri } from '#lib/platform.ts'
import {
  DEFAULT_PAPER_ID,
  isPaperId,
  resolvePaper,
  sanitizeCustomPaper,
  type CustomPaper,
  type LineLength,
  type PaperRef
} from '@pencilt/themes'
import { DEFAULT_READING_FONT, DEFAULT_WRITING_FONT, findFont, loadFont, READING_FONTS } from '@pencilt/ui'

export type WindowTheme = 'light' | 'dark' | 'system'
export type ViewMode = 'write' | 'split' | 'read'

export interface Prefs {
  theme: WindowTheme
  paper: PaperRef
  customPapers: CustomPaper[]
  readingFont: string
  writingFont: string
  textSize: number
  writingSize: number
  lineLength: LineLength
  lineNumbers: boolean
  spellcheck: boolean
  formatBar: boolean
  pdfPageSize: 'a4' | 'letter'
  pdfMargin: 'narrow' | 'normal' | 'wide'
}

export const DEFAULT_PREFS: Prefs = {
  theme: 'system',
  paper: DEFAULT_PAPER_ID,
  customPapers: [],
  readingFont: DEFAULT_READING_FONT,
  writingFont: DEFAULT_WRITING_FONT,
  textSize: 20,
  writingSize: 15,
  lineLength: 'book',
  lineNumbers: false,
  spellcheck: true,
  formatBar: true,
  pdfPageSize: 'a4',
  pdfMargin: 'normal'
}

export const TEXT_SIZE = { min: 14, max: 28 }
export const WRITING_SIZE = { min: 12, max: 22 }
export const MAX_CUSTOM_PAPERS = 12
const STORAGE_KEY = 'pencilt:prefs'
const LINE_LENGTHS: LineLength[] = ['narrow', 'book', 'wide']

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

export function sanitizePrefs(raw: unknown): Prefs {
  const input = raw && typeof raw === 'object' ? (raw as Partial<Record<keyof Prefs, unknown>>) : {}
  const fonts = READING_FONTS.map((font) => font.family)
  const customPapers = (Array.isArray(input.customPapers) ? input.customPapers : [])
    .map((paper: unknown) => sanitizeCustomPaper(paper, fonts))
    .filter((paper, index, all): paper is CustomPaper => !!paper && all.findIndex((p) => p?.id === paper.id) === index)
    .slice(0, MAX_CUSTOM_PAPERS)
  const paper = input.paper
  return {
    theme: input.theme === 'light' || input.theme === 'dark' ? input.theme : 'system',
    paper: isPaperId(paper) || customPapers.some((p) => p.id === paper) ? (paper as PaperRef) : DEFAULT_PREFS.paper,
    customPapers,
    readingFont:
      typeof input.readingFont === 'string' && findFont(input.readingFont) ? input.readingFont : DEFAULT_READING_FONT,
    writingFont:
      typeof input.writingFont === 'string' && findFont(input.writingFont) ? input.writingFont : DEFAULT_WRITING_FONT,
    textSize: clamp(input.textSize, TEXT_SIZE.min, TEXT_SIZE.max, DEFAULT_PREFS.textSize),
    writingSize: clamp(input.writingSize, WRITING_SIZE.min, WRITING_SIZE.max, DEFAULT_PREFS.writingSize),
    lineLength: LINE_LENGTHS.includes(input.lineLength as LineLength)
      ? (input.lineLength as LineLength)
      : DEFAULT_PREFS.lineLength,
    lineNumbers: input.lineNumbers === true,
    spellcheck: input.spellcheck !== false,
    formatBar: input.formatBar !== false,
    pdfPageSize: input.pdfPageSize === 'letter' ? 'letter' : 'a4',
    pdfMargin: input.pdfMargin === 'narrow' || input.pdfMargin === 'wide' ? input.pdfMargin : 'normal'
  }
}

function readStored(): Prefs {
  try {
    return sanitizePrefs(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}'))
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

const prefs = $state<Prefs>(typeof window === 'undefined' ? { ...DEFAULT_PREFS } : readStored())
let systemDark = $state(false)

export function getPrefs(): Prefs {
  return prefs
}

export function resolvedMode(): 'light' | 'dark' {
  if (prefs.theme === 'system') return systemDark ? 'dark' : 'light'
  return prefs.theme
}

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Private windows can block storage; preferences then last for this session only.
  }
}

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]): void {
  prefs[key] = value
  if (key === 'paper') prefs.readingFont = resolvePaper(value as PaperRef, prefs.customPapers).readingFont
  persist()
  applyPrefs()
}

export function resetPrefs(): void {
  Object.assign(prefs, { ...DEFAULT_PREFS, customPapers: prefs.customPapers })
  persist()
  applyPrefs()
}

export function saveCustomPaper(paper: CustomPaper): void {
  const exists = prefs.customPapers.some((p) => p.id === paper.id)
  prefs.customPapers = exists
    ? prefs.customPapers.map((p) => (p.id === paper.id ? paper : p))
    : [...prefs.customPapers, paper].slice(-MAX_CUSTOM_PAPERS)
  prefs.paper = paper.id
  prefs.readingFont = paper.readingFont
  persist()
  applyPrefs()
}

export function deleteCustomPaper(id: string): void {
  prefs.customPapers = prefs.customPapers.filter((p) => p.id !== id)
  if (prefs.paper === id) {
    prefs.paper = DEFAULT_PREFS.paper
    prefs.readingFont = resolvePaper(prefs.paper).readingFont
  }
  persist()
  applyPrefs()
}

function applyNativeTheme(mode: 'light' | 'dark'): void {
  if (isTauri()) {
    import('@tauri-apps/api/window')
      .then(({ getCurrentWindow }) => getCurrentWindow().setTheme(prefs.theme === 'system' ? null : mode))
      .catch(() => {})
  }
  if (isCapacitor()) {
    import('@capacitor/status-bar')
      .then(({ StatusBar, Style }) => StatusBar.setStyle({ style: mode === 'dark' ? Style.Dark : Style.Light }))
      .catch(() => {})
  }
}

export function applyPrefs(): void {
  if (typeof document === 'undefined') return
  const mode = resolvedMode()
  const root = document.documentElement
  root.classList.toggle('dark', mode === 'dark')
  root.dataset.theme = mode
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.remove())
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.content = mode === 'dark' ? '#111316' : '#fefcf8'
  document.head.appendChild(meta)
  loadFont(prefs.readingFont)
  loadFont(prefs.writingFont)
  applyNativeTheme(mode)
}

if (typeof window !== 'undefined') {
  const query = window.matchMedia('(prefers-color-scheme: dark)')
  systemDark = query.matches
  query.addEventListener('change', (event) => {
    systemDark = event.matches
    applyPrefs()
  })
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    Object.assign(prefs, readStored())
    applyPrefs()
  })
}
