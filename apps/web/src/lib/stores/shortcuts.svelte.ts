import { shell } from '#lib/platform.ts'

const STORAGE_KEY = 'pencilt:shortcuts'
const inBrowser = typeof window !== 'undefined' && shell() === 'web'

export type ShortcutGroup = 'General' | 'Notes' | 'View'

export interface ShortcutDef {
  id: string
  label: string
  group: ShortcutGroup
  binding: string
}

export const SHORTCUTS: ShortcutDef[] = [
  { id: 'palette', label: 'Open the command palette', group: 'General', binding: 'mod+p' },
  { id: 'settings', label: 'Open settings', group: 'General', binding: 'mod+,' },
  { id: 'toggleLibrary', label: 'Show or hide the library', group: 'General', binding: 'mod+\\' },
  { id: 'newNote', label: 'New note', group: 'Notes', binding: inBrowser ? 'mod+alt+n' : 'mod+n' },
  { id: 'newFolder', label: 'New folder', group: 'Notes', binding: inBrowser ? '' : 'mod+shift+n' },
  { id: 'duplicateNote', label: 'Duplicate note', group: 'Notes', binding: 'mod+shift+d' },
  { id: 'exportPdf', label: 'Export as PDF', group: 'Notes', binding: 'mod+shift+e' },
  { id: 'viewWrite', label: 'Write', group: 'View', binding: 'mod+alt+1' },
  { id: 'viewSplit', label: 'Split', group: 'View', binding: 'mod+alt+2' },
  { id: 'viewRead', label: 'Read', group: 'View', binding: 'mod+alt+3' }
]

export const EDITOR_SHORTCUTS: { label: string; binding: string }[] = [
  { label: 'Bold', binding: 'mod+b' },
  { label: 'Italic', binding: 'mod+i' },
  { label: 'Inline code', binding: 'mod+e' },
  { label: 'Link', binding: 'mod+k' },
  { label: 'Strikethrough', binding: 'mod+shift+x' },
  { label: 'Code block', binding: 'mod+shift+k' },
  { label: 'Bullet list', binding: 'mod+shift+8' },
  { label: 'Numbered list', binding: 'mod+shift+7' },
  { label: 'Task', binding: 'mod+shift+9' },
  { label: 'Quote', binding: 'mod+shift+.' },
  { label: 'Find in note', binding: 'mod+f' },
  { label: 'Rename note', binding: 'f2' }
]

const RESERVED = new Set([
  ...EDITOR_SHORTCUTS.map((s) => s.binding),
  'mod+z',
  'mod+shift+z',
  'mod+y',
  'mod+a',
  'mod+c',
  'mod+v',
  'mod+x',
  'mod+s',
  'mod+backspace'
])

let overrides = $state<Record<string, string>>({})

if (typeof window !== 'undefined') {
  try {
    overrides = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
  } catch {
    overrides = {}
  }
}

function persist(): void {
  try {
    if (Object.keys(overrides).length) localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Custom shortcuts last for this session if storage is unavailable.
  }
}

export function bindingFor(id: string): string {
  return overrides[id] ?? SHORTCUTS.find((s) => s.id === id)?.binding ?? ''
}

export function isCustomised(id: string): boolean {
  return id in overrides
}

export function setBinding(id: string, combo: string): void {
  overrides = { ...overrides, [id]: combo }
  persist()
}

export function resetBinding(id: string): void {
  const next = { ...overrides }
  delete next[id]
  overrides = next
  persist()
}

export function resetAllBindings(): void {
  overrides = {}
  persist()
}

export function conflictFor(id: string, combo: string): string | null {
  if (RESERVED.has(combo)) return 'the editor'
  const other = SHORTCUTS.find((s) => s.id !== id && bindingFor(s.id) === combo)
  return other ? other.label : null
}

const CODE_KEYS: Record<string, string> = {
  '\\': 'Backslash',
  '/': 'Slash',
  ',': 'Comma',
  '.': 'Period',
  '[': 'BracketLeft',
  ']': 'BracketRight',
  ';': 'Semicolon',
  "'": 'Quote',
  '-': 'Minus',
  '=': 'Equal',
  '`': 'Backquote'
}

function codeFor(key: string): string | null {
  if (/^[a-z]$/.test(key)) return `Key${key.toUpperCase()}`
  if (/^[0-9]$/.test(key)) return `Digit${key}`
  return CODE_KEYS[key] ?? null
}

export function matches(combo: string, event: KeyboardEvent): boolean {
  if (!combo) return false
  const parts = combo.toLowerCase().split('+')
  const key = parts.filter((p) => !['mod', 'ctrl', 'shift', 'alt'].includes(p))[0]
  if (!key) return false
  const wantsMod = parts.includes('mod')
  const wantsCtrl = parts.includes('ctrl')
  const hasMod = event.metaKey || event.ctrlKey
  if (wantsMod !== hasMod && !wantsCtrl) return false
  if (wantsCtrl && !event.ctrlKey) return false
  if (parts.includes('shift') !== event.shiftKey) return false
  if (parts.includes('alt') !== event.altKey) return false
  const code = codeFor(key)
  if (code && event.code === code) return true
  return event.key.toLowerCase() === key
}

export function matchesShortcut(id: string, event: KeyboardEvent): boolean {
  return matches(bindingFor(id), event)
}

export function comboFromEvent(event: KeyboardEvent): string | null {
  if (['Control', 'Meta', 'Alt', 'Shift'].includes(event.key)) return null
  const parts: string[] = []
  if (event.metaKey || event.ctrlKey) parts.push('mod')
  if (event.altKey) parts.push('alt')
  if (event.shiftKey) parts.push('shift')
  if (!parts.includes('mod') && !/^F\d{1,2}$/.test(event.key)) return null
  const fromCode = /^Key([A-Z])$/.exec(event.code)?.[1]?.toLowerCase() ?? /^Digit(\d)$/.exec(event.code)?.[1]
  const fromMap = Object.entries(CODE_KEYS).find(([, code]) => code === event.code)?.[0]
  parts.push(fromCode ?? fromMap ?? event.key.toLowerCase())
  return parts.join('+')
}
