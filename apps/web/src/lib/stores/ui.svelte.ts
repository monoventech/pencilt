import type { ViewMode } from '#lib/stores/prefs.svelte.ts'

const UI_KEY = 'pencilt:ui'

interface StoredUi {
  view: ViewMode
  libraryOpen: boolean
}

function readStored(): StoredUi {
  try {
    const raw = JSON.parse(localStorage.getItem(UI_KEY) ?? '{}') as Partial<StoredUi>
    const view = raw.view === 'split' || raw.view === 'read' ? raw.view : 'write'
    return { view, libraryOpen: raw.libraryOpen !== false }
  } catch {
    return { view: 'write', libraryOpen: true }
  }
}

const stored = typeof window === 'undefined' ? { view: 'write' as ViewMode, libraryOpen: true } : readStored()

let view = $state<ViewMode>(stored.view)
let libraryOpen = $state(stored.libraryOpen)
let libraryBeforeRead = $state<boolean | null>(null)
let paletteOpen = $state(false)
let paletteQuery = $state('')
let phone = $state(false)
let phoneScreen = $state<'library' | 'note'>('library')

function persist(): void {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify({ view, libraryOpen }))
  } catch {
    // Layout preferences are a convenience; losing them is harmless.
  }
}

export const ui = {
  get view() {
    return view
  },
  get libraryOpen() {
    return libraryOpen
  },
  get paletteOpen() {
    return paletteOpen
  },
  get paletteQuery() {
    return paletteQuery
  },
  get phone() {
    return phone
  },
  get phoneScreen() {
    return phoneScreen
  }
}

export function setView(next: ViewMode): void {
  if (phone && next === 'split') next = 'write'
  if (next === view) return
  if (next === 'read' && !phone) {
    libraryBeforeRead = libraryOpen
    libraryOpen = false
  } else if (view === 'read' && libraryBeforeRead !== null) {
    libraryOpen = libraryBeforeRead
    libraryBeforeRead = null
  }
  view = next
  persist()
}

export function setLibraryOpen(open: boolean): void {
  libraryOpen = open
  if (view === 'read') libraryBeforeRead = null
  persist()
}

export function toggleLibrary(): void {
  setLibraryOpen(!libraryOpen)
}

export function openPalette(query = ''): void {
  paletteQuery = query
  paletteOpen = true
}

export function closePalette(): void {
  paletteOpen = false
}

export function setPhoneScreen(screen: 'library' | 'note'): void {
  phoneScreen = screen
}

if (typeof window !== 'undefined') {
  const query = window.matchMedia('(max-width: 639px)')
  phone = query.matches
  if (phone && view === 'split') view = 'write'
  query.addEventListener('change', (event) => {
    phone = event.matches
    if (phone && view === 'split') view = 'write'
  })
}
