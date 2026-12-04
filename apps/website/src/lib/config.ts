const updater = 'https://updates.pencilt.com'

export const config = {
  appUrl: import.meta.env.DEV ? 'http://localhost:5173' : 'https://app.pencilt.com',
  siteUrl: 'https://pencilt.com',
  githubUrl: 'https://github.com/monoventech/pencilt',
  sourceIsPublic: true,
  publicReleases: false,
  updaterUrl: updater,
  downloads: {
    dmg: `${updater}/download/latest/dmg`,
    exe: `${updater}/download/latest/exe`,
    deb: `${updater}/download/latest/deb`,
    rpm: `${updater}/download/latest/rpm`,
    appimage: `${updater}/download/latest/appimage`
  }
} as const

export const navLinks = [
  { href: '/#features', label: 'Features' },
  { href: '/download/', label: 'Download' }
] as const
