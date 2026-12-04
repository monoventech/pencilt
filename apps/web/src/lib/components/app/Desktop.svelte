<script lang="ts">
  import { newNote, pickImportFiles } from '#lib/commands.ts'
  import Editor from '#lib/components/app/Editor.svelte'
  import Library from '#lib/components/app/Library.svelte'
  import NoteHeader from '#lib/components/app/NoteHeader.svelte'
  import Reader from '#lib/components/app/Reader.svelte'
  import StatusFooter from '#lib/components/app/StatusFooter.svelte'
  import { formatShortcut } from '#lib/platform.ts'
  import { activeNote, library } from '#lib/stores/library.svelte.ts'
  import { paperStyle } from '#lib/paper.ts'
  import { getPrefs } from '#lib/stores/prefs.svelte.ts'
  import { getPaper } from '@pencilt/themes'
  import { bindingFor } from '#lib/stores/shortcuts.svelte.ts'
  import { ui } from '#lib/stores/ui.svelte.ts'
  import Button from '@pencilt/ui/components/Button.svelte'

  const note = $derived(activeNote())
  const paperName = $derived(getPaper(getPrefs().paper).name)
  let splitRatio = $state<number | null>(null)
</script>

<div class="flex h-dvh w-full overflow-hidden bg-background text-foreground">
  {#if ui.libraryOpen}
    <Library />
  {/if}

  <main
    class="flex min-w-0 flex-1 flex-col"
    style="{paperStyle()}; background: {ui.view === 'read' && note ? 'var(--pp-canvas)' : 'var(--paper)'}"
    aria-label="Note">
    <NoteHeader />

    {#if note}
      <div id="note-surface" role="tabpanel" aria-labelledby="tab-{ui.view}" class="flex min-h-0 flex-1">
        {#if ui.view === 'write'}
          <div class="grain min-h-0 flex-1">
            <Editor {note} mode="write" />
          </div>
        {:else if ui.view === 'split'}
          <section aria-label="Markdown source" class="flex min-h-0 min-w-0 flex-1 flex-col border-r border-border">
            <p
              class="m-0 shrink-0 px-[clamp(24px,4vw,64px)] pt-6 text-xs font-medium tracking-[0.02em] text-muted-foreground">
              Source
            </p>
            <div class="min-h-0 flex-1">
              <Editor {note} mode="split" onscroll={(ratio) => (splitRatio = ratio)} />
            </div>
          </section>
          <section aria-label="Rendered preview" class="min-h-0 min-w-0 flex-1">
            <Reader {note} variant="split" scrollRatio={splitRatio} label="Preview · Paper: {paperName}" />
          </section>
        {:else}
          <div class="min-h-0 flex-1">
            <Reader {note} variant="full" />
          </div>
        {/if}
      </div>
      <StatusFooter />
    {:else if library.loaded}
      <div class="grain flex flex-1 items-center justify-center px-8">
        <div class="max-w-sm text-center">
          <h2 class="m-0 font-display text-3xl font-medium tracking-tight">
            {library.documents.length ? 'Pick a note to keep going.' : 'Nothing here yet.'}
          </h2>
          <p class="mt-3 mb-6 text-sm leading-relaxed text-muted-foreground">
            {library.documents.length
              ? 'Choose one from the library, or start a fresh page.'
              : 'Start a note, or bring in .md files you already have.'}
          </p>
          <div class="flex flex-wrap justify-center gap-2">
            <Button onclick={() => void newNote()}>Start writing</Button>
            {#if !library.documents.length}
              <Button variant="outline" onclick={pickImportFiles}>Import notes</Button>
            {/if}
          </div>
          <p class="mt-4 text-xs text-muted-foreground">New note: {formatShortcut(bindingFor('newNote'))}</p>
        </div>
      </div>
    {/if}
  </main>
</div>
