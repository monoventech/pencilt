<script lang="ts">
  import { newNote, openSettings, runExport } from '#lib/commands.ts'
  import CommandPalette from '#lib/components/app/CommandPalette.svelte'
  import Desktop from '#lib/components/app/Desktop.svelte'
  import Dialogs from '#lib/components/app/Dialogs.svelte'
  import FirstRun from '#lib/components/app/FirstRun.svelte'
  import OtherTabOpen from '#lib/components/app/OtherTabOpen.svelte'
  import PhoneLibrary from '#lib/components/phone/PhoneLibrary.svelte'
  import PhoneNote from '#lib/components/phone/PhoneNote.svelte'
  import Toasts from '#lib/components/ui/Toasts.svelte'
  import { getDialog, openDialog } from '#lib/stores/dialogs.svelte.ts'
  import { activeNote, duplicateNote, importFiles, library, showFirstRun } from '#lib/stores/library.svelte.ts'
  import { matchesShortcut } from '#lib/stores/shortcuts.svelte.ts'
  import { toast } from '#lib/stores/toast.svelte.ts'
  import { openPalette, setPhoneScreen, setView, toggleLibrary, ui } from '#lib/stores/ui.svelte.ts'

  const note = $derived(activeNote())
  let dragging = $state(false)

  $effect(() => {
    if (ui.phone && !note && ui.phoneScreen === 'note') setPhoneScreen('library')
  })

  function onkeydown(event: KeyboardEvent) {
    if (event.defaultPrevented || getDialog() || ui.paletteOpen) return
    const run = (action: () => unknown) => {
      event.preventDefault()
      void action()
    }
    if (matchesShortcut('palette', event)) return run(() => openPalette())
    if (matchesShortcut('settings', event)) return run(() => openSettings())
    if (showFirstRun()) {
      if (matchesShortcut('newNote', event)) run(newNote)
      return
    }
    if (matchesShortcut('newNote', event)) return run(newNote)
    if (matchesShortcut('newFolder', event)) return run(() => openDialog({ kind: 'newFolder', parentId: null }))
    if (matchesShortcut('toggleLibrary', event) && !ui.phone) return run(toggleLibrary)
    if (matchesShortcut('viewWrite', event)) return run(() => setView('write'))
    if (matchesShortcut('viewSplit', event)) return run(() => setView('split'))
    if (matchesShortcut('viewRead', event)) return run(() => setView('read'))
    if (!note) return
    if (matchesShortcut('exportPdf', event)) return run(() => runExport('pdf'))
    if (matchesShortcut('duplicateNote', event)) return run(() => duplicateNote(note.id))
    if (event.key === 'F2' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      return run(() => openDialog({ kind: 'renameNote', id: note.id }))
    }
  }

  function hasFiles(event: DragEvent): boolean {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files')
  }

  async function ondrop(event: DragEvent) {
    if (!hasFiles(event)) return
    event.preventDefault()
    dragging = false
    const files = Array.from(event.dataTransfer?.files ?? [])
    const count = await importFiles(files)
    if (count === 0) toast('Only .md and .txt files can be imported.', 'error')
    else toast(count === 1 ? 'Imported 1 note.' : `Imported ${count} notes.`)
  }
</script>

<svelte:window
  {onkeydown}
  ondragover={(event) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    dragging = true
  }}
  ondragleave={(event) => {
    if (!event.relatedTarget) dragging = false
  }}
  ondrop={(event) => void ondrop(event)} />

<svelte:head>
  <title>{note && !showFirstRun() ? `${note.title} · Pencilt` : 'Pencilt'}</title>
</svelte:head>

{#if !library.loaded}
  {#if library.waitingForOtherTab}
    <OtherTabOpen />
  {:else}
    <div class="h-dvh bg-paper" aria-busy="true" aria-label="Loading your notes"></div>
  {/if}
{:else if showFirstRun()}
  <FirstRun />
{:else if ui.phone}
  {#if ui.phoneScreen === 'note' && note}
    <PhoneNote {note} />
  {:else}
    <PhoneLibrary />
  {/if}
{:else}
  <Desktop />
{/if}

{#if dragging}
  <div
    class="pointer-events-none fixed inset-3 z-[70] grid place-items-center rounded-2xl border-2 border-dashed border-primary bg-[color-mix(in_oklab,var(--background)_80%,transparent)]">
    <p class="m-0 text-base font-medium">Drop .md files to import them</p>
  </div>
{/if}

<CommandPalette />
<Dialogs />
<Toasts />
