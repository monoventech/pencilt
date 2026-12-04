export type Platform = 'macos' | 'windows' | 'linux' | 'other'

export function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'other'
  const data = (navigator as { userAgentData?: { platform?: string } }).userAgentData
  const hint = `${data?.platform ?? ''} ${navigator.userAgent}`.toLowerCase()
  if (/iphone|ipad|android/.test(hint)) return 'other'
  if (hint.includes('mac')) return 'macos'
  if (hint.includes('win')) return 'windows'
  if (hint.includes('linux') || hint.includes('x11')) return 'linux'
  return 'other'
}

export const PLATFORM_NAMES: Record<Exclude<Platform, 'other'>, string> = {
  macos: 'Mac',
  windows: 'Windows',
  linux: 'Linux'
}
