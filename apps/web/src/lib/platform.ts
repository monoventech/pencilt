export type Shell = 'web' | 'desktop' | 'phone-app'

export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

export function isCapacitor(): boolean {
  if (typeof window === 'undefined' || !('Capacitor' in window)) return false
  const capacitor = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
  return capacitor?.isNativePlatform?.() ?? false
}

export function shell(): Shell {
  if (isTauri()) return 'desktop'
  if (isCapacitor()) return 'phone-app'
  return 'web'
}

function platformString(): string {
  if (typeof navigator === 'undefined') return ''
  const data = (navigator as { userAgentData?: { platform?: string } }).userAgentData
  return `${data?.platform ?? ''} ${navigator.platform ?? ''} ${navigator.userAgent ?? ''}`
}

export const isApple = /Mac|iPhone|iPad|iPod/i.test(platformString())
export const isMac = /Mac/i.test(platformString()) && !/iPhone|iPad/i.test(platformString())
export const isIOS = /iPhone|iPad|iPod/i.test(platformString())
export const isWindows = /Win/i.test(platformString())

export function deviceName(): string {
  const ua = platformString()
  if (/iPad/i.test(ua)) return 'iPad'
  if (/iPhone|iPod/i.test(ua)) return 'iPhone'
  if (/Android/i.test(ua)) return 'phone'
  if (/Mac/i.test(ua)) return 'Mac'
  if (/Win/i.test(ua)) return 'PC'
  return 'computer'
}

export function storageLabel(): string {
  return shell() === 'web' ? 'In this browser' : `On this ${deviceName()}`
}

const MAC_SYMBOLS: Record<string, string> = {
  mod: '⌘',
  ctrl: '⌃',
  shift: '⇧',
  alt: '⌥',
  backspace: '⌫',
  enter: '↵',
  escape: 'esc',
  '\\': '\\',
  tab: '⇥'
}

const ORDER = ['ctrl', 'alt', 'shift', 'mod']

export function formatShortcut(combo: string): string {
  if (!combo) return ''
  const parts = combo.toLowerCase().split('+')
  const keys = parts.filter((p) => !ORDER.includes(p))
  const mods = ORDER.filter((m) => parts.includes(m))
  if (isApple) {
    return [...mods.map((m) => MAC_SYMBOLS[m]), ...keys.map((k) => MAC_SYMBOLS[k] ?? k.toUpperCase())].join('')
  }
  const names: Record<string, string> = { mod: 'Ctrl', ctrl: 'Ctrl', shift: 'Shift', alt: 'Alt' }
  const ordered = ['mod', 'ctrl', 'alt', 'shift'].filter((m) => parts.includes(m))
  return [...ordered.map((m) => names[m]), ...keys.map((k) => (k.length === 1 ? k.toUpperCase() : k))]
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .join('+')
}
