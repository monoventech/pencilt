<script lang="ts">
  import { newNote, openSettings } from '#lib/commands.ts'
  import { deviceName, shell } from '#lib/platform.ts'
  import { openDialog } from '#lib/stores/dialogs.svelte.ts'
  import {
    ALL_NOTES,
    folderName,
    folderTree,
    library,
    notesIn,
    openNote,
    setFolderFilter
  } from '#lib/stores/library.svelte.ts'
  import { openPalette, setPhoneScreen } from '#lib/stores/ui.svelte.ts'
  import { shortDate } from '#lib/utils/dates.ts'
  import BookMarked from '@lucide/svelte/icons/book-marked'
  import Ellipsis from '@lucide/svelte/icons/ellipsis'
  import FolderPlus from '@lucide/svelte/icons/folder-plus'
  import TextCursorInput from '@lucide/svelte/icons/text-cursor-input'
  import Trash2 from '@lucide/svelte/icons/trash-2'
  import Sheet from '#lib/components/ui/Sheet.svelte'
  import Plus from '@lucide/svelte/icons/plus'
  import Search from '@lucide/svelte/icons/search'
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal'
  import { getExcerpt } from '@pencilt/editor'
  import PenciltLockup from '@pencilt/ui/brand/PenciltLockup.svelte'
  import Button from '@pencilt/ui/components/Button.svelte'

  const filter = $derived(library.folderFilter)
  const notes = $derived(notesIn(filter))
  const title = $derived(filter === ALL_NOTES ? 'All notes' : (folderName(filter) ?? 'Notes'))
  const where = shell() === 'web' ? 'in this browser' : `on this ${deviceName()}`
  const chips = $derived([
    { id: ALL_NOTES, name: 'All' },
    ...folderTree().map((row) => ({ id: row.folder.id, name: row.folder.name }))
  ])

  let folderSheet = $state(false)

  function open(id: string) {
    openNote(id)
    setPhoneScreen('note')
  }
</script>

<div class="flex h-dvh flex-col bg-background">
  <header class="shrink-0 px-5" style="padding-top: calc(var(--safe-top) + 12px)">
    <div class="flex h-11 items-center justify-between">
      <PenciltLockup size={22} />
      <button
        type="button"
        class="-mr-2 grid size-11 place-items-center rounded-md text-foreground"
        aria-label="Settings"
        onclick={() => openSettings()}>
        <SlidersHorizontal size={20} />
      </button>
    </div>
    <div class="mt-5 flex items-start justify-between gap-3">
      <h1 class="m-0 min-w-0 font-display text-[34px] leading-[1.08] font-medium tracking-[-0.02em]">{title}</h1>
      {#if filter !== ALL_NOTES}
        <button
          type="button"
          class="-mr-2 grid size-11 shrink-0 place-items-center rounded-md text-muted-foreground"
          aria-label="Folder actions"
          onclick={() => (folderSheet = true)}>
          <Ellipsis size={20} />
        </button>
      {/if}
    </div>
    <p class="mt-1.5 mb-0 text-[13px] text-muted-foreground">
      {notes.length}
      {notes.length === 1 ? 'note' : 'notes'} · {where}
    </p>
  </header>

  <nav aria-label="Folders" class="scroll-thin flex shrink-0 gap-2 overflow-x-auto px-5 pt-4 pb-3">
    {#each chips as chip (chip.id)}
      <button
        type="button"
        class={[
          'h-11 shrink-0 rounded-md border px-4 text-[15px] whitespace-nowrap transition-colors',
          filter === chip.id ? 'border-primary bg-accent font-medium text-accent-foreground' : 'border-border bg-card'
        ]}
        aria-pressed={filter === chip.id}
        onclick={() => setFolderFilter(chip.id)}>
        {chip.name}
      </button>
    {/each}
    <button
      type="button"
      class="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-dashed border-border text-muted-foreground"
      aria-label="New folder"
      onclick={() => openDialog({ kind: 'newFolder', parentId: null })}>
      <FolderPlus size={18} />
    </button>
  </nav>

  <main class="scroll-thin min-h-0 flex-1 overflow-y-auto px-5" aria-label="Notes">
    {#if notes.length === 0}
      <div class="pt-10 text-center">
        <p class="m-0 font-display text-2xl font-medium">Nothing here yet.</p>
        <p class="mt-2 text-[15px] text-muted-foreground">
          Tap New to start a note in {title === 'All notes' ? 'your library' : title}.
        </p>
      </div>
    {:else}
      <ul class="m-0 list-none p-0" aria-label="Notes">
        {#each notes as note (note.id)}
          <li class="border-b border-border last:border-b-0">
            <button type="button" class="block w-full py-4 text-left" onclick={() => open(note.id)}>
              <span class="flex items-baseline justify-between gap-3">
                <span class="min-w-0 truncate text-base font-semibold">{note.title}</span>
                <span class="shrink-0 text-[13px] text-muted-foreground">{shortDate(note.updatedAt)}</span>
              </span>
              <span class="mt-1 line-clamp-2 font-display text-base leading-snug text-muted-foreground">
                {getExcerpt(note.content, 140) || 'Empty note'}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </main>

  <div
    class="flex shrink-0 items-center gap-2.5 border-t border-border bg-background px-4 pt-3"
    style="padding-bottom: calc(12px + var(--safe-bottom))">
    <button
      type="button"
      class="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md border border-input bg-card px-3 text-left text-[15px] text-muted-foreground"
      onclick={() => openPalette()}>
      <Search size={17} />Search notes
    </button>
    <Button size="lg" class="w-[102px]" onclick={() => void newNote()}><Plus size={18} />New</Button>
  </div>
</div>

<Sheet open={folderSheet} {title} onOpenChange={(next) => (folderSheet = next)}>
  <ul class="m-0 list-none p-0">
    <li>
      <button
        type="button"
        class="flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] hover:bg-accent"
        onclick={() => {
          folderSheet = false
          openDialog({ kind: 'renameFolder', id: filter })
        }}>
        <TextCursorInput size={19} class="text-muted-foreground" />Rename folder
      </button>
    </li>
    <li>
      <button
        type="button"
        class="flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] hover:bg-accent"
        onclick={() => {
          folderSheet = false
          if (filter !== ALL_NOTES) openDialog({ kind: 'exportBook', folderId: filter })
        }}>
        <BookMarked size={19} class="text-muted-foreground" />Export as a book
      </button>
    </li>
    <li>
      <button
        type="button"
        class="flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] text-destructive hover:bg-accent"
        onclick={() => {
          folderSheet = false
          openDialog({ kind: 'deleteFolder', id: filter })
        }}>
        <Trash2 size={19} />Delete folder
      </button>
    </li>
  </ul>
</Sheet>
