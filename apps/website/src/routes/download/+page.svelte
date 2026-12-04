<script lang="ts">
  import { config } from '#lib/config.ts'
  import { linkTo } from '#lib/links.ts'
  import { detectPlatform, type Platform } from '#lib/platform.ts'
  import { fetchLatestRelease, formatMonth, formatSize, type LatestRelease } from '#lib/releases.ts'
  import Download from '@lucide/svelte/icons/download'
  import Globe from '@lucide/svelte/icons/globe'
  import Smartphone from '@lucide/svelte/icons/smartphone'
  import Badge from '@pencilt/ui/components/Badge.svelte'
  import Button from '@pencilt/ui/components/Button.svelte'
  import { onMount } from 'svelte'

  type Desktop = Exclude<Platform, 'other'>

  let detected = $state<Platform>('other')
  let release = $state<LatestRelease | null>(null)
  let loaded = $state(false)

  onMount(() => {
    detected = detectPlatform()
    void fetchLatestRelease().then((latest) => {
      release = latest
      loaded = true
    })
  })

  const order = $derived<Desktop[]>(
    detected === 'windows'
      ? ['windows', 'macos', 'linux']
      : detected === 'linux'
        ? ['linux', 'macos', 'windows']
        : ['macos', 'windows', 'linux']
  )
  const highlighted = $derived<Desktop>(detected === 'other' ? 'macos' : detected)

  function meta(key: 'dmg' | 'exe'): string | null {
    if (!release) return null
    const size = formatSize(release.assets[key]?.size)
    return size ? `${release.version} · ${size}` : release.version
  }

  const intro = $derived(
    release
      ? `Version ${release.version}, released ${formatMonth(release.publishedAt)}. Free.`
      : 'Free for macOS, Windows and Linux.'
  )
</script>

<svelte:head>
  <title>Download · Pencilt</title>
  <meta name="description" content="Download Pencilt for macOS, Windows and Linux, or use it in your browser." />
  <link rel="canonical" href="https://pencilt.com/download/" />
</svelte:head>

<div class="site-container py-14 md:py-24">
  <div class="mx-auto max-w-[1040px]">
    <h1 class="m-0 font-display text-[42px] leading-tight font-normal tracking-[-0.02em] md:text-[60px]">
      Download Pencilt
    </h1>
    <p class="mt-4 mb-12 text-lg text-muted-foreground" aria-live="polite">{intro}</p>

    <div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div class="flex flex-col gap-4">
        {#each order as platform (platform)}
          {@const isHighlighted = platform === highlighted}
          <article
            class={[
              'flex flex-wrap items-center justify-between gap-5 rounded-2xl border bg-card p-7',
              isHighlighted ? 'border-primary' : 'border-border'
            ]}
            aria-labelledby="platform-{platform}">
            {#if platform === 'macos'}
              <div class="min-w-0">
                <h2 id="platform-{platform}" class="m-0 flex items-center gap-2.5 text-xl font-medium">
                  macOS {#if detected === 'macos'}<Badge>Detected</Badge>{/if}
                </h2>
                <p class="mt-1 mb-0 text-[15px] text-muted-foreground">Apple silicon and Intel</p>
              </div>
              <div class="flex flex-col items-end gap-2">
                <Button href={config.downloads.dmg} variant={isHighlighted ? 'primary' : 'outline'} size="lg">
                  <Download size={16} />Download .dmg
                </Button>
                {#if meta('dmg')}<span class="font-mono text-xs text-muted-foreground">{meta('dmg')}</span>{/if}
              </div>
              <p class="m-0 w-full text-[13px] leading-snug text-muted-foreground">
                The Mac app isn't notarized yet. If macOS won't open it, go to System Settings, then Privacy and
                Security, and choose Open Anyway.
              </p>
            {:else if platform === 'windows'}
              <div class="min-w-0">
                <h2 id="platform-{platform}" class="m-0 flex items-center gap-2.5 text-xl font-medium">
                  Windows {#if detected === 'windows'}<Badge>Detected</Badge>{/if}
                </h2>
                <p class="mt-1 mb-0 text-[15px] text-muted-foreground">Windows 10 and later</p>
              </div>
              <div class="flex flex-col items-end gap-2">
                <Button href={config.downloads.exe} variant={isHighlighted ? 'primary' : 'outline'} size="lg">
                  <Download size={16} />Download .exe
                </Button>
                {#if meta('exe')}<span class="font-mono text-xs text-muted-foreground">{meta('exe')}</span>{/if}
              </div>
              <p class="m-0 w-full text-[13px] leading-snug text-muted-foreground">
                The installer isn't signed yet, so Windows may warn you. Choose More info, then Run anyway.
              </p>
            {:else}
              <div class="min-w-0">
                <h2 id="platform-{platform}" class="m-0 flex items-center gap-2.5 text-xl font-medium">
                  Linux {#if detected === 'linux'}<Badge>Detected</Badge>{/if}
                </h2>
                <p class="mt-1 mb-0 text-[15px] text-muted-foreground">Pick the package for your distribution.</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <Button href={config.downloads.deb} variant="outline" size="lg" aria-label="Download the .deb package">
                  .deb
                </Button>
                <Button href={config.downloads.rpm} variant="outline" size="lg" aria-label="Download the .rpm package">
                  .rpm
                </Button>
                <Button href={config.downloads.appimage} variant="outline" size="lg" aria-label="Download the AppImage">
                  .AppImage
                </Button>
              </div>
            {/if}
          </article>
        {/each}
        {#if config.publicReleases}
          <p class="m-0 mt-2 text-sm text-muted-foreground">
            Release notes are on the <a {...linkTo(`${config.githubUrl}/releases`)} class="link-underline">
              GitHub releases page
            </a>.
          </p>
        {:else if loaded && !release}
          <p class="m-0 mt-2 text-sm text-muted-foreground" role="status">
            Couldn't load the version details just now. The download buttons still work.
          </p>
        {/if}
      </div>

      <aside class="flex flex-col gap-4" aria-label="Other ways to use Pencilt">
        <article class="rounded-2xl border border-border bg-paper p-7">
          <Globe size={24} class="mb-4" />
          <h2 class="m-0 mb-2 text-lg font-medium">Or skip the download</h2>
          <p class="m-0 mb-5 text-[15px] leading-relaxed text-muted-foreground">
            The same editor runs in your browser at app.pencilt.com.
          </p>
          <a {...linkTo(config.appUrl)} class="link-underline text-[15px]">Open the web app</a>
        </article>
        <article class="rounded-2xl border border-border bg-muted p-7">
          <Smartphone size={24} class="mb-4 text-muted-foreground" />
          <h2 class="m-0 mb-2 text-lg font-medium">iOS and Android</h2>
          <p class="m-0 text-[15px] leading-relaxed text-muted-foreground">The phone apps are coming soon.</p>
        </article>
      </aside>
    </div>
  </div>
</div>
