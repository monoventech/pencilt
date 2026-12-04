export interface FontOption {
  family: string
  stack: string
  bundled: boolean
}

const serif = "Georgia, 'Times New Roman', serif"
const sans = 'ui-sans-serif, system-ui, sans-serif'
const mono = "ui-monospace, 'SFMono-Regular', Menlo, monospace"

function font(family: string, fallback: string, bundledAs?: string): FontOption {
  const names = bundledAs ? `'${bundledAs}', '${family}'` : `'${family}'`
  return { family, stack: `${names}, ${fallback}`, bundled: Boolean(bundledAs) }
}

export const READING_FONTS: FontOption[] = [
  font('Newsreader', serif, 'Newsreader Variable'),
  font('Literata', serif),
  font('Source Serif 4', serif),
  font('Lora', serif),
  font('Merriweather', serif),
  font('Crimson Pro', serif),
  font('EB Garamond', serif),
  font('Libre Baskerville', serif),
  font('Spectral', serif),
  font('IBM Plex Serif', serif),
  font('Hanken Grotesk', sans, 'Hanken Grotesk Variable'),
  font('Inter', sans),
  font('Atkinson Hyperlegible Next', sans),
  font('Courier Prime', mono)
]

export const WRITING_FONTS: FontOption[] = [
  font('JetBrains Mono', mono, 'JetBrains Mono Variable'),
  font('IBM Plex Mono', mono),
  font('Fira Code', mono),
  font('Source Code Pro', mono),
  font('Roboto Mono', mono),
  font('Cascadia Code', mono),
  font('Courier Prime', mono),
  font('Space Mono', mono)
]

export const DEFAULT_READING_FONT = 'Newsreader'
export const DEFAULT_WRITING_FONT = 'JetBrains Mono'

const allFonts = [...READING_FONTS, ...WRITING_FONTS]

export function findFont(family: string): FontOption | undefined {
  return allFonts.find((f) => f.family === family)
}

export function fontStack(family: string, kind: 'reading' | 'writing' = 'reading'): string {
  const known = findFont(family)
  if (known) return known.stack
  return `'${family}', ${kind === 'writing' ? mono : serif}`
}

export function googleFontsHref(family: string): string {
  const name = encodeURIComponent(family).replace(/%20/g, '+')
  return `https://fonts.googleapis.com/css2?family=${name}:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&display=swap`
}

export function loadFont(family: string): void {
  if (typeof document === 'undefined') return
  const known = findFont(family)
  if (!known || known.bundled) return
  const id = `pencilt-font-${family.replace(/\s+/g, '-').toLowerCase()}`
  if (document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = googleFontsHref(family)
  document.head.appendChild(link)
}
