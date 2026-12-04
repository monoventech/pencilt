<script lang="ts">
  import { newNote, openSettings, runExport } from '#lib/commands.ts'
  import { menuContent, menuItem, menuItemDanger, menuSeparator } from '#lib/components/ui/menu.ts'
  import { formatShortcut } from '#lib/platform.ts'
  import { openDialog } from '#lib/stores/dialogs.svelte.ts'
  import {
    ALL_NOTES,
    duplicateNote,
    folderCount,
    folderName,
    folderTree,
    library,
    locationLabel,
    moveNote,
    notesIn,
    openNote,
    setFolderFilter
  } from '#lib/stores/library.svelte.ts'
  import { bindingFor } from '#lib/stores/shortcuts.svelte.ts'
  import { openPalette } from '#lib/stores/ui.svelte.ts'
  import { shortDate } from '#lib/utils/dates.ts'
  import BookMarked from '@lucide/svelte/icons/book-marked'
  import Copy from '@lucide/svelte/icons/copy'
  import FileDown from '@lucide/svelte/icons/file-down'
  import Folder from '@lucide/svelte/icons/folder'
  import FolderInput from '@lucide/svelte/icons/folder-input'
  import FolderPlus from '@lucide/svelte/icons/folder-plus'
  import HardDrive from '@lucide/svelte/icons/hard-drive'
  import Plus from '@lucide/svelte/icons/plus'
  import Search from '@lucide/svelte/icons/search'
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal'
  import TextCursorInput from '@lucide/svelte/icons/text-cursor-input'
  import Trash2 from '@lucide/svelte/icons/trash-2'
  import { getExcerpt } from '@pencilt/editor'
  import PenciltLockup from '@pencilt/ui/brand/PenciltLockup.svelte'
  import Kbd from '@pencilt/ui/components/Kbd.svelte'
  import { ContextMenu } from 'bits-ui'

  const filter = $derived(library.folderFilter)
  const notes = $derived(notesIn(filter))
  const tree = $derived(folderTree())
  const location = $derived(locationLabel())
  const listLabel = $derived(filter === ALL_NOTES ? 'All notes' : (folderName(filter) ?? 'Notes'))

  let dragId = $state<string | null>(null)
  let dropTarget = $state<string | null>(null)

  function onDragStart(event: DragEvent, id: string) {
    dragId = id
    event.dataTransfer?.setData('text/plain', id)
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
  }

  function onDrop(event: DragEvent, folderId: string | null) {
    event.preventDefault()
    const id = dragId ?? event.dataTransfer?.getData('text/plain')
    dragId = null
    dropTarget = null
    if (id) void moveNote(id, folderId)
  }

  function onDragOver(event: DragEvent, target: string) {
    if (!dragId) return
    event.preventDefault()
    dropTarget = target
  }
</script>

<aside
  aria-label="Library"
  class="flex h-full w-[272px] shrink-0 flex-col border-r border-border bg-sidebar text-foreground">
  <div
    class="flex h-[60px] shrink-0 items-center justify-between gap-3 pr-3 pl-5"
    style="padding-left: max(20px, var(--traffic-lights))"
    data-tauri-drag-region>
    <PenciltLockup size={24} />
    <button
      type="button"
      class="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      aria-label="New note"
      title="New note ({formatShortcut(bindingFor('newNote'))})"
      onclick={() => void newNote()}>
      <Plus size={18} />
    </button>
  </div>

  <div class="px-3 pb-3">
    <button
      type="button"
      class="flex h-9 w-full items-center gap-2 rounded-md border border-input bg-background px-3 text-left text-sm text-muted-foreground transition-colors hover:border-[color-mix(in_oklab,var(--muted-foreground)_40%,var(--border))]"
      onclick={() => openPalette()}>
      <Search size={15} />
      <span class="flex-1">Search or jump to</span>
      <Kbd>{formatShortcut(bindingFor('palette'))}</Kbd>
    </button>
  </div>

  <div class="scroll-thin min-h-0 flex-1 overflow-y-auto px-3 pb-3">
    <div class="flex h-8 items-center justify-between pr-0.5 pl-2">
      <h2 class="m-0 text-xs font-medium tracking-[0.02em] text-muted-foreground">Folders</h2>
      <button
        type="button"
        class="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
        aria-label="New folder"
        title="New folder"
        onclick={() => openDialog({ kind: 'newFolder', parentId: null })}>
        <FolderPlus size={15} />
      </button>
    </div>

    <ul class="m-0 flex list-none flex-col gap-0.5 p-0" aria-label="Folders">
      <li>
        <button
          type="button"
          class={[
            'flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm transition-colors',
            filter === ALL_NOTES ? 'bg-accent font-medium text-accent-foreground' : 'hover:bg-accent/60',
            dropTarget === ALL_NOTES && 'ring-2 ring-ring'
          ]}
          aria-current={filter === ALL_NOTES ? 'true' : undefined}
          onclick={() => setFolderFilter(ALL_NOTES)}
          ondragover={(e) => onDragOver(e, ALL_NOTES)}
          ondragleave={() => (dropTarget = null)}
          ondrop={(e) => onDrop(e, null)}>
          <Folder size={16} class="text-muted-foreground" />
          <span class="min-w-0 flex-1 truncate">All notes</span>
          <span class="text-xs text-muted-foreground tabular">{library.documents.length}</span>
        </button>
      </li>
      {#each tree as row (row.folder.id)}
        <li>
          <ContextMenu.Root>
            <ContextMenu.Trigger>
              {#snippet child({ props })}
                <button
                  {...props}
                  type="button"
                  class={[
                    'flex h-9 w-full items-center gap-2.5 rounded-md pr-2 text-left text-sm transition-colors',
                    filter === row.folder.id ? 'bg-accent font-medium text-accent-foreground' : 'hover:bg-accent/60',
                    dropTarget === row.folder.id && 'ring-2 ring-ring'
                  ]}
                  style="padding-left: {8 + row.depth * 16}px"
                  aria-current={filter === row.folder.id ? 'true' : undefined}
                  onclick={() => setFolderFilter(row.folder.id)}
                  ondragover={(e) => onDragOver(e, row.folder.id)}
                  ondragleave={() => (dropTarget = null)}
                  ondrop={(e) => onDrop(e, row.folder.id)}>
                  <Folder size={16} class="text-muted-foreground" />
                  <span class="min-w-0 flex-1 truncate">{row.folder.name}</span>
                  <span class="text-xs text-muted-foreground tabular">{folderCount(row.folder.id)}</span>
                </button>
              {/snippet}
            </ContextMenu.Trigger>
            <ContextMenu.Portal>
              <ContextMenu.Content class={menuContent}>
                <ContextMenu.Item
                  class={menuItem}
                  onSelect={() => openDialog({ kind: 'renameFolder', id: row.folder.id })}>
                  <TextCursorInput size={15} />Rename folder
                </ContextMenu.Item>
                <ContextMenu.Item
                  class={menuItem}
                  onSelect={() => openDialog({ kind: 'newFolder', parentId: row.folder.id })}>
                  <FolderPlus size={15} />New folder inside
                </ContextMenu.Item>
                <ContextMenu.Item
                  class={menuItem}
                  onSelect={() => openDialog({ kind: 'exportBook', folderId: row.folder.id })}>
                  <BookMarked size={15} />Export as a book…
                </ContextMenu.Item>
                <ContextMenu.Separator class={menuSeparator} />
                <ContextMenu.Item
                  class={menuItemDanger}
                  onSelect={() => openDialog({ kind: 'deleteFolder', id: row.folder.id })}>
                  <Trash2 size={15} />Delete folder
                </ContextMenu.Item>
              </ContextMenu.Content>
            </ContextMenu.Portal>
          </ContextMenu.Root>
        </li>
      {/each}
    </ul>

    <div class="mx-2 my-3 h-px bg-border"></div>

    <h2 class="m-0 mb-1.5 px-2 text-xs font-medium tracking-[0.02em] text-muted-foreground">{listLabel}</h2>

    {#if notes.length === 0}
      <div class="px-2 py-3 text-sm text-muted-foreground">
        <p class="m-0">Nothing in here yet.</p>
        <button
          type="button"
          class="mt-1 rounded-sm text-sm font-medium text-primary hover:underline hover:underline-offset-4"
          onclick={() => void newNote()}>
          Start a note
        </button>
      </div>
    {:else}
      <ul class="m-0 flex list-none flex-col gap-0.5 p-0" aria-label="Notes in {listLabel}">
        {#each notes as note (note.id)}
          {@const active = note.id === library.activeId}
          <li>
            <ContextMenu.Root>
              <ContextMenu.Trigger>
                {#snippet child({ props })}
                  <button
                    {...props}
                    type="button"
                    draggable="true"
                    class={[
                      'block w-full rounded-xl border px-2.5 py-2 text-left transition-colors',
                      active ? 'border-border bg-card shadow-sm' : 'border-transparent hover:bg-accent/60',
                      dragId === note.id && 'opacity-60'
                    ]}
                    aria-current={active ? 'true' : undefined}
                    onclick={() => openNote(note.id)}
                    ondragstart={(e) => onDragStart(e, note.id)}
                    ondragend={() => {
                      dragId = null
                      dropTarget = null
                    }}>
                    <span class="flex items-baseline justify-between gap-3">
                      <span class="min-w-0 truncate text-sm font-medium text-foreground">{note.title}</span>
                      <span class="shrink-0 text-xs text-muted-foreground">{shortDate(note.updatedAt)}</span>
                    </span>
                    <span class="mt-0.5 block truncate text-[13px] leading-snug text-muted-foreground">
                      {getExcerpt(note.content, 90) || 'Empty note'}
                    </span>
                  </button>
                {/snippet}
              </ContextMenu.Trigger>
              <ContextMenu.Portal>
                <ContextMenu.Content class={menuContent}>
                  <ContextMenu.Item class={menuItem} onSelect={() => openDialog({ kind: 'renameNote', id: note.id })}>
                    <TextCursorInput size={15} />Rename
                  </ContextMenu.Item>
                  <ContextMenu.Item class={menuItem} onSelect={() => openDialog({ kind: 'moveNote', id: note.id })}>
                    <FolderInput size={15} />Move to a folder
                  </ContextMenu.Item>
                  <ContextMenu.Item class={menuItem} onSelect={() => void duplicateNote(note.id)}>
                    <Copy size={15} />Duplicate
                  </ContextMenu.Item>
                  <ContextMenu.Item
                    class={menuItem}
                    onSelect={() => {
                      openNote(note.id)
                      void runExport('pdf')
                    }}>
                    <FileDown size={15} />Export as PDF
                  </ContextMenu.Item>
                  <ContextMenu.Separator class={menuSeparator} />
                  <ContextMenu.Item
                    class={menuItemDanger}
                    onSelect={() => openDialog({ kind: 'deleteNote', id: note.id })}>
                    <Trash2 size={15} />Delete
                  </ContextMenu.Item>
                </ContextMenu.Content>
              </ContextMenu.Portal>
            </ContextMenu.Root>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <div class="flex shrink-0 items-center gap-3 border-t border-border py-3 pr-3 pl-5">
    <HardDrive size={16} class="text-muted-foreground" />
    <div class="min-w-0 flex-1">
      <p class="m-0 text-[13px] leading-tight font-medium">{location.label}</p>
      <p class="m-0 truncate font-mono text-[11px] leading-snug text-muted-foreground" title={location.detail}>
        {location.detail}
      </p>
    </div>
    <button
      type="button"
      class="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      aria-label="Settings"
      title="Settings ({formatShortcut(bindingFor('settings'))})"
      onclick={() => openSettings()}>
      <SlidersHorizontal size={17} />
    </button>
  </div>
</aside>
