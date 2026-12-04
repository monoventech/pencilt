import { parse } from 'yaml'

export interface ChangelogEntry {
  version: string
  date: string
  title: string
  summary: string
  points: string[]
}

export function parseEntry(raw: string): ChangelogEntry | null {
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(raw.trim())
  if (!match) return null
  const meta = parse(match[1] ?? '') as { version?: string; date?: string | Date; title?: string }
  if (!meta?.version) return null
  const body = (match[2] ?? '').trim()
  const blocks = body.split(/\n\s*\n/)
  const paragraphs = blocks.filter((b) => !b.trim().startsWith('- '))
  const points = blocks
    .filter((b) => b.trim().startsWith('- '))
    .flatMap((b) => b.split('\n').map((line) => line.replace(/^-\s+/, '').trim()))
    .filter(Boolean)
  const date = meta.date instanceof Date ? meta.date.toISOString().slice(0, 10) : String(meta.date ?? '')
  return {
    version: String(meta.version),
    date,
    title: meta.title ?? `Version ${meta.version}`,
    summary: paragraphs.join(' ').replace(/\s+/g, ' ').trim(),
    points
  }
}

function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    const diff = (pb[i] ?? 0) - (pa[i] ?? 0)
    if (diff) return diff
  }
  return 0
}

export function loadChangelog(): ChangelogEntry[] {
  const files = import.meta.glob('/src/content/changelog/*.md', { eager: true, query: '?raw', import: 'default' })
  return Object.values(files)
    .map((raw) => parseEntry(raw as string))
    .filter((entry): entry is ChangelogEntry => entry !== null)
    .sort((a, b) => compareVersions(a.version, b.version))
}

export function formatReleaseDate(iso: string): string {
  const date = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}
