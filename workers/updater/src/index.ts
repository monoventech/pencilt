import {
  assetNameForUrl,
  findInstaller,
  pickInstallers,
  PLATFORM_MATCHERS,
  type GitHubAsset,
  type PlatformKey
} from './assets'

interface Env {
  GITHUB_TOKEN: string
  GITHUB_REPO?: string
}

function repoOf(env: Env): string {
  return env.GITHUB_REPO || 'monoventech/pencilt'
}
const GITHUB_API = 'https://api.github.com'
const CACHE_TTL = 300 // 5 minutes

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders() })
    }

    let response: Response

    try {
      if (url.pathname === '/' || url.pathname === '/latest.json') {
        response = await handleLatestJson(env, url.origin)
      } else if (url.pathname === '/latest-release') {
        response = await handleLatestRelease(env)
      } else if (url.pathname === '/releases') {
        response = await handleReleases(env)
      } else if (url.pathname.startsWith('/download/latest/')) {
        response = await handleLatestDownload(env, url.pathname)
      } else if (url.pathname.startsWith('/download/')) {
        response = await handleDownload(env, url.pathname)
      } else {
        response = new Response('Not Found', { status: 404 })
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error'
      response = new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Add CORS headers to all responses
    for (const [key, value] of Object.entries(corsHeaders())) {
      response.headers.set(key, value)
    }

    return response
  }
} satisfies ExportedHandler<Env>

/**
 * GET /latest.json
 * Fetches the latest non-prerelease release's latest.json asset,
 * rewrites download URLs to proxy through this worker.
 */
async function handleLatestJson(env: Env, origin: string): Promise<Response> {
  const release = await githubFetch(env, `/repos/${repoOf(env)}/releases/latest`)
  if (!release.ok) {
    return new Response('No release found', { status: 404 })
  }

  const releaseData = (await release.json()) as GitHubRelease
  const asset = releaseData.assets.find((a: GitHubAsset) => a.name === 'latest.json')
  if (!asset) {
    return new Response('latest.json not found in release', { status: 404 })
  }

  // Download the actual latest.json content
  const assetRes = await githubFetch(env, null, asset.url, 'application/octet-stream')
  if (!assetRes.ok) {
    return new Response('Failed to fetch latest.json', { status: 502 })
  }

  const latestJson = (await assetRes.json()) as UpdateManifest
  const tag = releaseData.tag_name

  // Rewrite platform URLs to go through this worker
  if (latestJson.platforms) {
    for (const platform of Object.values(latestJson.platforms)) {
      if (platform.url) {
        const filename = assetNameForUrl(platform.url, releaseData.assets)
        platform.url = `${origin}/download/${tag}/${encodeURIComponent(filename)}`
      }
    }
  }

  return new Response(JSON.stringify(latestJson), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${CACHE_TTL}`
    }
  })
}

async function handleLatestRelease(env: Env): Promise<Response> {
  const res = await githubFetch(env, `/repos/${repoOf(env)}/releases/latest`)
  if (!res.ok) return new Response('No release found', { status: 404 })
  const release = (await res.json()) as GitHubRelease
  const body = {
    version: release.tag_name.replace(/^v/, ''),
    publishedAt: release.published_at,
    assets: pickInstallers(release.assets)
  }
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${CACHE_TTL}` }
  })
}

/**
 * GET /releases
 * Proxies the GitHub releases list API (used for beta update checks).
 */
async function handleReleases(env: Env): Promise<Response> {
  const res = await githubFetch(env, `/repos/${repoOf(env)}/releases?per_page=5`)
  if (!res.ok) {
    return new Response('Failed to fetch releases', { status: res.status })
  }

  const releases = (await res.json()) as GitHubRelease[]

  // Strip down to only the fields the app needs
  const slim = releases.map((r: GitHubRelease) => ({
    tag_name: r.tag_name,
    prerelease: r.prerelease,
    published_at: r.published_at,
    body: r.body,
    html_url: r.html_url
  }))

  return new Response(JSON.stringify(slim), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${CACHE_TTL}`
    }
  })
}

/**
 * GET /download/latest/:platform
 * Resolves the latest release and finds the matching asset by platform.
 * Supported platforms: dmg, msi, exe, deb, appimage, rpm
 */
async function handleLatestDownload(env: Env, pathname: string): Promise<Response> {
  const match = pathname.match(/^\/download\/latest\/(.+)$/)
  if (!match) {
    return new Response('Invalid download path', { status: 400 })
  }

  const platform = (match[1] ?? '').toLowerCase()

  if (!(platform in PLATFORM_MATCHERS)) {
    return new Response(`Unknown platform: ${platform}. Use one of: ${Object.keys(PLATFORM_MATCHERS).join(', ')}`, {
      status: 400
    })
  }

  const releaseRes = await githubFetch(env, `/repos/${repoOf(env)}/releases/latest`)
  if (!releaseRes.ok) {
    return new Response('No release found', { status: 404 })
  }

  const release = (await releaseRes.json()) as GitHubRelease
  const asset = findInstaller(release.assets, platform as PlatformKey)
  if (!asset) {
    return new Response('Asset not found for this platform', { status: 404 })
  }

  const assetRes = await githubFetch(env, null, asset.url, 'application/octet-stream')
  if (!assetRes.ok) {
    return new Response('Failed to download asset', { status: 502 })
  }

  return new Response(assetRes.body, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(asset.size),
      'Content-Disposition': `attachment; filename="${asset.name}"`
    }
  })
}

/**
 * GET /download/:tag/:assetName
 * Proxies a release asset download from GitHub.
 */
async function handleDownload(env: Env, pathname: string): Promise<Response> {
  const match = pathname.match(/^\/download\/([^/]+)\/(.+)$/)
  if (!match) {
    return new Response('Invalid download path', { status: 400 })
  }

  const tag = match[1] ?? ''
  const assetName = decodeURIComponent(match[2] ?? '')

  // Get the release by tag
  const releaseRes = await githubFetch(env, `/repos/${repoOf(env)}/releases/tags/${tag}`)
  if (!releaseRes.ok) {
    return new Response('Release not found', { status: 404 })
  }

  const release = (await releaseRes.json()) as GitHubRelease
  const asset = release.assets.find((a: GitHubAsset) => a.name === assetName)
  if (!asset) {
    return new Response('Asset not found', { status: 404 })
  }

  // Stream the asset through
  const assetRes = await githubFetch(env, null, asset.url, 'application/octet-stream')
  if (!assetRes.ok) {
    return new Response('Failed to download asset', { status: 502 })
  }

  return new Response(assetRes.body, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(asset.size),
      'Content-Disposition': `attachment; filename="${assetName}"`
    }
  })
}

// ── Helpers ──────────────────────────────────

function githubFetch(env: Env, path: string | null, fullUrl?: string, accept?: string): Promise<Response> {
  const url = fullUrl ?? `${GITHUB_API}${path}`
  return fetch(url, {
    headers: {
      Authorization: `token ${env.GITHUB_TOKEN}`,
      Accept: accept ?? 'application/vnd.github+json',
      'User-Agent': 'pencilt-updater'
    }
  })
}

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }
}

// ── Types ────────────────────────────────────

interface GitHubRelease {
  tag_name: string
  prerelease: boolean
  published_at: string
  body: string
  html_url: string
  assets: GitHubAsset[]
}

interface UpdatePlatform {
  url: string
  signature: string
}

interface UpdateManifest {
  version: string
  platforms: Record<string, UpdatePlatform>
}
