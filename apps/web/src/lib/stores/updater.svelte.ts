import { isTauri } from '#lib/platform.ts'

export type UpdateStatus = 'idle' | 'checking' | 'available' | 'downloading' | 'ready' | 'up-to-date' | 'error'

export interface UpdateInfo {
  version: string
  body: string
  date: string
  isBeta: boolean
  downloadUrl?: string
}

let status = $state<UpdateStatus>('idle')
let updateInfo = $state<UpdateInfo | null>(null)
let error = $state<string | null>(null)
let progress = $state<number>(0)

export function getUpdateStatus() {
  return status
}
export function getUpdateInfo() {
  return updateInfo
}
export function getUpdateError() {
  return error
}
export function getUpdateProgress() {
  return progress
}

export async function getCurrentVersion(): Promise<string> {
  if (!isTauri()) return '0.0.0'
  try {
    const { getVersion } = await import('@tauri-apps/api/app')
    return await getVersion()
  } catch {
    return '0.0.0'
  }
}

/**
 * Check for updates. Uses the Tauri updater for stable releases.
 * When includeBeta is true, also checks GitHub API for pre-releases.
 */
export async function checkForUpdates(includeBeta: boolean = false): Promise<void> {
  if (!isTauri()) return

  status = 'checking'
  error = null
  updateInfo = null
  progress = 0

  try {
    // Check stable via Tauri updater plugin
    const { check } = await import('@tauri-apps/plugin-updater')

    let update = null
    try {
      update = await check()
    } catch (checkErr) {
      // The updater throws when no releases exist yet (404 from endpoint).
      // Treat this as "no update available" rather than a hard error.
      const msg = checkErr instanceof Error ? checkErr.message : String(checkErr)
      if (msg.includes('Could not fetch') || msg.includes('404') || msg.includes('release')) {
        // No releases published yet — fall through to beta check or up-to-date
      } else {
        throw checkErr
      }
    }

    if (update) {
      status = 'available'
      updateInfo = {
        version: update.version,
        body: update.body ?? '',
        date: update.date ?? '',
        isBeta: false
      }
      return
    }

    // If no stable update and beta enabled, check GitHub API
    if (includeBeta) {
      const found = await checkBetaUpdate()
      if (found) return
    }

    status = 'up-to-date'
  } catch (err) {
    status = 'error'
    error = err instanceof Error ? err.message : String(err)
  }
}

async function checkBetaUpdate(): Promise<boolean> {
  try {
    const currentVersion = await getCurrentVersion()
    const response = await fetch('https://updates.pencilt.com/releases')

    if (!response.ok) return false
    const releases = await response.json()
    if (!Array.isArray(releases) || releases.length === 0) return false

    // Find the newest release (including pre-releases) that's newer than current
    const latest = releases[0]
    const latestVersion = latest.tag_name.replace(/^v/, '')

    if (compareVersions(latestVersion, currentVersion) > 0) {
      status = 'available'
      updateInfo = {
        version: latestVersion,
        body: latest.body ?? '',
        date: latest.published_at ?? '',
        isBeta: latest.prerelease === true,
        downloadUrl: latest.html_url
      }
      return true
    }
  } catch {
    // Beta check failed silently
  }
  return false
}

/**
 * Download and install a stable update via the Tauri updater.
 */
export async function downloadAndInstall(): Promise<void> {
  if (!isTauri() || !updateInfo) return

  // Beta updates open the release page instead
  if (updateInfo.isBeta && updateInfo.downloadUrl) {
    window.open(updateInfo.downloadUrl, '_blank')
    return
  }

  try {
    status = 'downloading'
    progress = 0

    const { check } = await import('@tauri-apps/plugin-updater')
    const update = await check()

    if (!update) {
      status = 'error'
      error = 'Update no longer available.'
      return
    }

    let downloaded = 0
    let contentLength = 0

    await update.downloadAndInstall((event) => {
      switch (event.event) {
        case 'Started':
          contentLength = event.data.contentLength ?? 0
          break
        case 'Progress':
          downloaded += event.data.chunkLength
          if (contentLength > 0) {
            progress = Math.round((downloaded / contentLength) * 100)
          }
          break
        case 'Finished':
          break
      }
    })

    status = 'ready'
  } catch (err) {
    status = 'error'
    error = err instanceof Error ? err.message : String(err)
  }
}

/**
 * Restart the app after an update has been installed.
 */
export async function restartApp(): Promise<void> {
  if (!isTauri()) return
  try {
    const { relaunch } = await import('@tauri-apps/plugin-process')
    await relaunch()
  } catch {
    // process plugin not available — tell user to restart manually
    error = 'Please restart Pencilt to complete the update.'
  }
}

export function resetUpdateState(): void {
  status = 'idle'
  updateInfo = null
  error = null
  progress = 0
}

function compareVersions(a: string, b: string): number {
  // Strip pre-release suffixes for comparison (e.g., "0.2.0-beta.1" → "0.2.0")
  // but treat pre-release as newer than current stable if base version is newer
  const parseVersion = (v: string) => {
    const [base, pre] = v.split('-', 2)
    return { parts: base!.split('.').map(Number), pre: pre ?? null }
  }

  const va = parseVersion(a)
  const vb = parseVersion(b)

  for (let i = 0; i < Math.max(va.parts.length, vb.parts.length); i++) {
    const na = va.parts[i] ?? 0
    const nb = vb.parts[i] ?? 0
    if (na > nb) return 1
    if (na < nb) return -1
  }

  // Same base version: release (no pre) > pre-release
  if (!va.pre && vb.pre) return 1
  if (va.pre && !vb.pre) return -1

  return 0
}
