import { describe, expect, test } from 'bun:test'
import { assetNameForUrl, findInstaller, pickInstallers } from './assets'

const assets = [
  { name: 'Pencilt_0.3.0_universal.app.tar.gz', url: 'https://api.github.com/repos/o/r/releases/assets/101', size: 1 },
  { name: 'Pencilt_0.3.0_x64-setup.exe', url: 'https://api.github.com/repos/o/r/releases/assets/102', size: 1 }
]

describe('assetNameForUrl', () => {
  test('maps a GitHub API asset url to the asset name', () => {
    expect(assetNameForUrl('https://api.github.com/repos/o/r/releases/assets/102', assets)).toBe(
      'Pencilt_0.3.0_x64-setup.exe'
    )
  })

  test('keeps the file name from a browser download url', () => {
    expect(
      assetNameForUrl('https://github.com/o/r/releases/download/v0.3.0/Pencilt_0.3.0_universal.app.tar.gz', assets)
    ).toBe('Pencilt_0.3.0_universal.app.tar.gz')
  })

  test('decodes encoded file names', () => {
    expect(assetNameForUrl('https://github.com/o/r/releases/download/v1/My%20App.dmg', [])).toBe('My App.dmg')
  })
})

describe('pickInstallers', () => {
  test('finds one installer per platform and skips signatures', () => {
    const picked = pickInstallers([
      { name: 'Pencilt_0.3.0_universal.dmg', url: 'a', size: 9_000_000 },
      { name: 'Pencilt_0.3.0_x64_en-US.msi', url: 'b', size: 7_000_000 },
      { name: 'Pencilt_0.3.0_x64_en-US.msi.sig', url: 'c', size: 400 },
      { name: 'Pencilt_0.3.0_amd64.AppImage', url: 'd', size: 80_000_000 },
      { name: 'Pencilt_0.3.0_amd64.deb', url: 'e', size: 6_000_000 }
    ])
    expect(picked.dmg?.size).toBe(9_000_000)
    expect(picked.msi?.name).toBe('Pencilt_0.3.0_x64_en-US.msi')
    expect(picked.appimage?.size).toBe(80_000_000)
    expect(picked.rpm).toBeUndefined()
  })
})

describe('findInstaller', () => {
  const release = [
    { name: 'Pencilt_0.3.0_universal.dmg', url: 'a', size: 1 },
    { name: 'Pencilt_0.3.0_x64-setup.exe', url: 'b', size: 2 },
    { name: 'Pencilt_0.3.0_x64-setup.exe.sig', url: 'c', size: 3 }
  ]

  test('finds the installer for a platform', () => {
    expect(findInstaller(release, 'dmg')?.name).toBe('Pencilt_0.3.0_universal.dmg')
  })

  test('sends .msi links to the Windows setup when a release has no .msi', () => {
    expect(findInstaller(release, 'msi')?.name).toBe('Pencilt_0.3.0_x64-setup.exe')
  })

  test('keeps the .msi when the release has one', () => {
    const withMsi = [...release, { name: 'Pencilt_0.3.0_x64_en-US.msi', url: 'd', size: 4 }]
    expect(findInstaller(withMsi, 'msi')?.name).toBe('Pencilt_0.3.0_x64_en-US.msi')
  })

  test('finds nothing when no installer matches', () => {
    expect(findInstaller(release, 'rpm')).toBeUndefined()
  })
})
