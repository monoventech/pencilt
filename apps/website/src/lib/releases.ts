import { config } from '#lib/config.ts'

export interface ReleaseAsset {
  name: string
  size: number
}

export interface LatestRelease {
  version: string
  publishedAt: string
  assets: Partial<Record<'dmg' | 'msi' | 'exe' | 'deb' | 'rpm' | 'appimage', ReleaseAsset>>
}

export async function fetchLatestRelease(fetcher: typeof fetch = fetch): Promise<LatestRelease | null> {
  try {
    const res = await fetcher(`${config.updaterUrl}/latest-release`, { headers: { accept: 'application/json' } })
    if (!res.ok) return null
    const data = (await res.json()) as LatestRelease
    return data?.version ? data : null
  } catch {
    return null
  }
}

export function formatSize(bytes: number | undefined): string | null {
  if (!bytes) return null
  const mb = bytes / (1024 * 1024)
  return `${mb >= 100 ? Math.round(mb) : mb.toFixed(1)} MB`
}

export function formatMonth(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}
