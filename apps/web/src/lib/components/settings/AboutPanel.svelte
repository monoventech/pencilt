<script lang="ts">
  import { isTauri } from '#lib/platform.ts'
  import {
    checkForUpdates,
    downloadAndInstall,
    getCurrentVersion,
    getUpdateError,
    getUpdateInfo,
    getUpdateProgress,
    getUpdateStatus,
    restartApp
  } from '#lib/stores/updater.svelte.ts'
  import PenciltLockup from '@pencilt/ui/brand/PenciltLockup.svelte'
  import MadeByMonoven from '@pencilt/ui/brand/MadeByMonoven.svelte'
  import Button from '@pencilt/ui/components/Button.svelte'
  import { onMount } from 'svelte'

  let version = $state<string | null>(null)
  const status = $derived(getUpdateStatus())
  const info = $derived(getUpdateInfo())
  const error = $derived(getUpdateError())
  const progress = $derived(getUpdateProgress())

  onMount(() => {
    if (isTauri()) void getCurrentVersion().then((v) => (version = v))
  })

  const links = [
    { href: 'https://pencilt.com', label: 'pencilt.com' },
    { href: 'https://pencilt.com/changelog', label: 'Changelog' },
    { href: 'https://github.com/monoventech/pencilt', label: 'Source code on GitHub' },
    { href: 'mailto:support@monoven.com', label: 'Email support' },
    { href: 'https://pencilt.com/legal/privacy', label: 'Privacy' },
    { href: 'https://pencilt.com/legal/terms', label: 'Terms' }
  ]
</script>

<div class="flex max-w-xl flex-col gap-8">
  <div class="flex items-center gap-5">
    <MadeByMonoven size={72} />
    <div>
      <PenciltLockup size={30} />
      <p class="mt-2 mb-0 text-sm text-muted-foreground">
        {version ? `Version ${version}` : 'Web app'} · Write in plain text. Read it like a book.
      </p>
    </div>
  </div>

  {#if isTauri()}
    <section aria-labelledby="updates-heading" class="flex flex-col gap-3">
      <h2 id="updates-heading" class="m-0 text-sm font-semibold">Updates</h2>
      <div role="status" class="text-[13px] leading-normal text-muted-foreground">
        {#if status === 'checking'}Checking for updates.
        {:else if status === 'up-to-date'}You have the latest version.
        {:else if status === 'available' && info}Version {info.version} is ready to download.
        {:else if status === 'downloading'}Downloading, {Math.round(progress)}%.
        {:else if status === 'ready'}The update is installed. Restart Pencilt to use it.
        {:else if status === 'error'}Couldn't check for updates. {error ?? ''}
        {:else}Pencilt checks GitHub releases for new versions.{/if}
      </div>
      <div class="flex gap-2">
        {#if status === 'available'}
          <Button onclick={() => void downloadAndInstall()}>Download and install</Button>
        {:else if status === 'ready'}
          <Button onclick={() => void restartApp()}>Restart now</Button>
        {:else}
          <Button
            variant="outline"
            onclick={() => void checkForUpdates(false)}
            disabled={status === 'checking' || status === 'downloading'}>
            Check for updates
          </Button>
        {/if}
      </div>
    </section>
  {/if}

  <section aria-labelledby="links-heading">
    <h2 id="links-heading" class="m-0 mb-2 text-sm font-semibold">Links</h2>
    <ul class="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-sm">
      {#each links as link (link.href)}
        <li>
          <a href={link.href} target="_blank" rel="noopener" class="hover:underline hover:underline-offset-4">
            {link.label}
          </a>
        </li>
      {/each}
    </ul>
  </section>

  <p class="m-0 text-[13px] text-muted-foreground">© 2026 Monoven Ltd.</p>
</div>
