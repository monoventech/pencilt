export interface GitHubAsset {
  name: string
  url: string
  size: number
}
export function assetNameForUrl(url: string, assets: GitHubAsset[]): string {
  const byApiUrl = assets.find((a) => a.url === url)
  if (byApiUrl) return byApiUrl.name
  return decodeURIComponent(url.split('/').pop() ?? '')
}

export type PlatformKey = 'dmg' | 'msi' | 'exe' | 'deb' | 'rpm' | 'appimage'

export const PLATFORM_MATCHERS: Record<PlatformKey, (name: string) => boolean> = {
  dmg: (n) => n.endsWith('.dmg'),
  msi: (n) => n.endsWith('.msi'),
  exe: (n) => n.endsWith('-setup.exe'),
  deb: (n) => n.endsWith('.deb'),
  rpm: (n) => n.endsWith('.rpm'),
  appimage: (n) => n.endsWith('.AppImage')
}

const FALLBACKS: Partial<Record<PlatformKey, PlatformKey>> = { msi: 'exe' }

export function findInstaller(assets: GitHubAsset[], platform: PlatformKey): GitHubAsset | undefined {
  const fallback = FALLBACKS[platform]
  return (
    assets.find((a) => PLATFORM_MATCHERS[platform](a.name)) ??
    (fallback ? assets.find((a) => PLATFORM_MATCHERS[fallback](a.name)) : undefined)
  )
}

export function pickInstallers(assets: GitHubAsset[]): Partial<Record<PlatformKey, { name: string; size: number }>> {
  const picked: Partial<Record<PlatformKey, { name: string; size: number }>> = {}
  for (const key of Object.keys(PLATFORM_MATCHERS) as PlatformKey[]) {
    const asset = assets.find((a) => PLATFORM_MATCHERS[key](a.name))
    if (asset) picked[key] = { name: asset.name, size: asset.size }
  }
  return picked
}
