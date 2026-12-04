<script lang="ts">
  import Modal from '#lib/components/ui/Modal.svelte'
  import { closeDialog } from '#lib/stores/dialogs.svelte.ts'
  import { library, listVersions, restoreVersion, saveNow, versionContent } from '#lib/stores/library.svelte.ts'
  import { getPrefs } from '#lib/stores/prefs.svelte.ts'
  import { toast } from '#lib/stores/toast.svelte.ts'
  import { ui } from '#lib/stores/ui.svelte.ts'
  import ChevronLeft from '@lucide/svelte/icons/chevron-left'
  import { getReadingStats } from '@pencilt/editor'
  import type { NoteVersion } from '@pencilt/storage'
  import { fontStack } from '@pencilt/ui'
  import Button from '@pencilt/ui/components/Button.svelte'

  let { noteId }: { noteId: string } = $props()

  const note = $derived(library.documents.find((d) => d.id === noteId))
  const prefs = $derived(getPrefs())
  const numbers = new Intl.NumberFormat()

  let versions = $state<NoteVersion[] | null>(null)
  let selected = $state<NoteVersion | null>(null)
  let preview = $state<string | null>(null)
  let busy = $state(false)

  $effect(() => {
    const id = noteId
    let cancelled = false
    void (async () => {
      await saveNow(id)
      const list = await listVersions(id).catch(() => [])
      if (cancelled) return
      versions = list
      if (!ui.phone && list[0]) void pick(list[0])
    })()
    return () => {
      cancelled = true
    }
  })

  async function pick(version: NoteVersion) {
    selected = version
    preview = null
    const text = await versionContent(noteId, version.id)
    if (selected?.id === version.id) preview = text ?? ''
  }

  function words(count: number): string {
    return `${numbers.format(count)} ${count === 1 ? 'word' : 'words'}`
  }

  function dayLabel(iso: string): string {
    const date = new Date(iso)
    const today = new Date()
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
    if (date.toDateString() === today.toDateString()) return 'Today'
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
    return date.toLocaleDateString(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric'
    })
  }

  function timeLabel(iso: string): string {
    return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  }

  function whenLabel(iso: string): string {
    const day = dayLabel(iso)
    return `${day === 'Today' || day === 'Yesterday' ? day.toLowerCase() : day} at ${timeLabel(iso)}`
  }

  function comparison(count: number): string {
    const now = getReadingStats(note?.content ?? '').words
    if (count === now) return 'same length as now'
    return `${numbers.format(Math.abs(count - now))} ${count > now ? 'more' : 'fewer'} than now`
  }

  const groups = $derived.by(() => {
    const out: { day: string; items: NoteVersion[] }[] = []
    for (const version of versions ?? []) {
      const day = dayLabel(version.savedAt)
      const last = out.at(-1)
      if (last?.day === day) last.items.push(version)
      else out.push({ day, items: [version] })
    }
    return out
  })

  async function restore() {
    const version = selected
    if (!version || busy) return
    busy = true
    const ok = await restoreVersion(noteId, version.id).catch(() => false)
    busy = false
    if (!ok) {
      toast("Couldn't restore that version.", 'error')
      return
    }
    closeDialog()
    toast(`Restored the version from ${whenLabel(version.savedAt)}. The text it replaced is in Version history.`)
  }
</script>

<Modal
  open
  title="Version history"
  description="Pencilt saves a copy of this note at most every 10 minutes while you write, and keeps the last 100."
  maxWidth={ui.phone ? 448 : 880}
  onOpenChange={(open) => !open && closeDialog()}>
  {#if versions === null}
    <p class="m-0 text-sm text-muted-foreground" role="status">Loading versions…</p>
  {:else if versions.length === 0}
    <p class="m-0 text-sm text-muted-foreground">No earlier versions yet. Copies appear here as you write.</p>
  {:else}
    <div class={ui.phone ? 'flex flex-col' : 'grid grid-cols-[220px_minmax(0,1fr)] gap-5'}>
      {#if !ui.phone || !selected}
        <div class="max-h-[55dvh] overflow-y-auto pr-1">
          {#each groups as group (group.day)}
            <h3 class="m-0 px-2.5 pt-3 pb-1 text-xs font-medium text-muted-foreground first:pt-0">{group.day}</h3>
            <ul class="m-0 flex list-none flex-col gap-0.5 p-0">
              {#each group.items as version (version.id)}
                {@const current = selected?.id === version.id}
                <li>
                  <button
                    type="button"
                    class={[
                      'flex h-11 w-full items-center justify-between gap-3 rounded-md px-2.5 text-left text-sm hover:bg-accent',
                      current && 'bg-accent text-accent-foreground'
                    ]}
                    aria-current={current ? 'true' : undefined}
                    aria-label="{group.day}, {timeLabel(version.savedAt)}, {words(version.wordCount)}"
                    onclick={() => void pick(version)}>
                    <span class="font-medium tabular-nums">{timeLabel(version.savedAt)}</span>
                    <span class="text-xs text-muted-foreground tabular-nums">{words(version.wordCount)}</span>
                  </button>
                </li>
              {/each}
            </ul>
          {/each}
        </div>
      {/if}
      {#if selected}
        <section aria-label="Preview" class="flex min-w-0 flex-col gap-3">
          {#if ui.phone}
            <button
              type="button"
              class="-ml-1 flex h-11 items-center gap-1 self-start rounded-md pr-2 text-sm text-muted-foreground hover:text-foreground"
              onclick={() => (selected = null)}>
              <ChevronLeft size={18} />All versions
            </button>
          {/if}
          <div aria-live="polite">
            <p class="m-0 text-sm font-medium first-letter:uppercase">{whenLabel(selected.savedAt)}</p>
            <p class="m-0 mt-0.5 text-xs text-muted-foreground">
              {words(selected.wordCount)}, {comparison(selected.wordCount)}
            </p>
          </div>
          <div
            class={[
              'overflow-y-auto rounded-lg border border-border bg-paper p-4 text-[14px] leading-relaxed break-words whitespace-pre-wrap text-foreground',
              ui.phone ? 'max-h-[32dvh]' : 'max-h-[55dvh]'
            ]}
            style="font-family: {fontStack(prefs.writingFont, 'writing')}">
            {#if preview === null}
              <span class="text-muted-foreground">Loading…</span>
            {:else}
              {preview}
            {/if}
          </div>
        </section>
      {/if}
    </div>
  {/if}
  {#snippet footer()}
    <Button variant="outline" onclick={closeDialog}>Close</Button>
    {#if selected}
      <Button onclick={() => void restore()} disabled={busy || preview === null}>Restore this version</Button>
    {/if}
  {/snippet}
</Modal>
