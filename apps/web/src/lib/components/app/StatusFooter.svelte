<script lang="ts">
  import { formatShortcut } from '#lib/platform.ts'
  import { activeNote } from '#lib/stores/library.svelte.ts'
  import { bindingFor } from '#lib/stores/shortcuts.svelte.ts'
  import { ui } from '#lib/stores/ui.svelte.ts'
  import { getReadingStats } from '@pencilt/editor'

  const note = $derived(activeNote())
  const stats = $derived(getReadingStats(note?.content ?? ''))
</script>

{#if note}
  {#if ui.view === 'read' && !ui.libraryOpen}
    <footer class="flex shrink-0 justify-center pt-1 pb-4 text-xs text-muted-foreground">
      <span>Focus mode · {formatShortcut(bindingFor('toggleLibrary'))} shows the library</span>
    </footer>
  {:else if ui.view !== 'read'}
    <footer
      class="flex h-10 shrink-0 items-center justify-end gap-4 px-5 text-xs text-muted-foreground"
      aria-label="Note details">
      <span class="tabular">{stats.words.toLocaleString('en-GB')} {stats.words === 1 ? 'word' : 'words'}</span>
      <span>{stats.minutes} min read</span>
      <span>Markdown</span>
    </footer>
  {/if}
{/if}
