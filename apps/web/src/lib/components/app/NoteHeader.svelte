<script lang="ts">
  import { runExport } from '#lib/commands.ts'
  import { menuContent, menuItem, menuItemDanger, menuLabel, menuSeparator } from '#lib/components/ui/menu.ts'
  import type { ExportKind } from '#lib/export.ts'
  import { allPapers, currentPaper } from '#lib/paper.ts'
  import { formatShortcut } from '#lib/platform.ts'
  import { openDialog } from '#lib/stores/dialogs.svelte.ts'
  import { activeNote, duplicateNote, folderName, library, setFolderFilter } from '#lib/stores/library.svelte.ts'
  import { getPrefs, setPref, type ViewMode } from '#lib/stores/prefs.svelte.ts'
  import { bindingFor } from '#lib/stores/shortcuts.svelte.ts'
  import { openPalette, setLibraryOpen, setView, toggleLibrary, ui } from '#lib/stores/ui.svelte.ts'
  import BookMarked from '@lucide/svelte/icons/book-marked'
  import BookOpen from '@lucide/svelte/icons/book-open'
  import Check from '@lucide/svelte/icons/check'
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import ChevronRight from '@lucide/svelte/icons/chevron-right'
  import CircleAlert from '@lucide/svelte/icons/circle-alert'
  import FileCode from '@lucide/svelte/icons/file-code-2'
  import FileDown from '@lucide/svelte/icons/file-down'
  import Hash from '@lucide/svelte/icons/hash'
  import History from '@lucide/svelte/icons/history'
  import Image from '@lucide/svelte/icons/image'
  import Copy from '@lucide/svelte/icons/copy'
  import Ellipsis from '@lucide/svelte/icons/ellipsis'
  import FolderInput from '@lucide/svelte/icons/folder-input'
  import PanelLeft from '@lucide/svelte/icons/panel-left'
  import Search from '@lucide/svelte/icons/search'
  import TextCursorInput from '@lucide/svelte/icons/text-cursor-input'
  import Trash2 from '@lucide/svelte/icons/trash-2'
  import { resolvePaper } from '@pencilt/themes'
  import PenciltLockup from '@pencilt/ui/brand/PenciltLockup.svelte'
  import Button from '@pencilt/ui/components/Button.svelte'
  import Kbd from '@pencilt/ui/components/Kbd.svelte'
  import Tabs from '@pencilt/ui/components/Tabs.svelte'
  import { DropdownMenu } from 'bits-ui'

  const note = $derived(activeNote())
  const folder = $derived(note ? folderName(note.folderId) : null)
  const prefs = $derived(getPrefs())
  const paper = $derived(currentPaper())
  const saving = $derived(note ? library.dirty.has(note.id) : false)

  const viewTabs: { id: ViewMode; label: string; controls: string }[] = [
    { id: 'write', label: 'Write', controls: 'note-surface' },
    { id: 'split', label: 'Split', controls: 'note-surface' },
    { id: 'read', label: 'Read', controls: 'note-surface' }
  ]

  const exports: { kind: ExportKind; label: string; hint?: string }[] = [
    { kind: 'pdf', label: 'Export as PDF' },
    { kind: 'html', label: 'Export as HTML' },
    { kind: 'markdown', label: 'Export as Markdown', hint: '.md, unchanged' },
    { kind: 'image', label: 'Export as image' },
    { kind: 'epub', label: 'Export as EPUB', hint: 'for e-readers' }
  ]

  const exportIcons = { pdf: FileDown, html: FileCode, markdown: Hash, image: Image, epub: BookMarked }

  function showFolder() {
    if (!note) return
    setFolderFilter(note.folderId ?? 'all')
    setLibraryOpen(true)
  }
</script>

<header
  class={[
    'flex min-h-[52px] shrink-0 flex-wrap items-end gap-x-4 gap-y-2 border-b border-border pr-4 pl-3',
    ui.view === 'read' ? 'bg-background' : ''
  ]}
  style:padding-left={ui.libraryOpen ? undefined : 'max(12px, var(--traffic-lights))'}
  data-tauri-drag-region>
  <div class="flex h-[51px] min-w-0 flex-[1_1_240px] items-center gap-1.5" data-tauri-drag-region>
    <button
      type="button"
      class="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      aria-label={ui.libraryOpen ? 'Hide library' : 'Show library'}
      aria-expanded={ui.libraryOpen}
      title="{ui.libraryOpen ? 'Hide' : 'Show'} library ({formatShortcut(bindingFor('toggleLibrary'))})"
      onclick={toggleLibrary}>
      <PanelLeft size={18} />
    </button>

    {#if !ui.libraryOpen}
      <button
        type="button"
        class="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        aria-label="Search notes and commands"
        title="Search ({formatShortcut(bindingFor('palette'))})"
        onclick={() => openPalette()}>
        <Search size={17} />
      </button>
      <span class="ml-1 hidden shrink-0 md:inline-flex"><PenciltLockup size={19} /></span>
      <span class="mx-2 hidden h-[18px] w-px shrink-0 bg-border md:block" aria-hidden="true"></span>
    {/if}

    {#if note}
      <nav aria-label="Breadcrumb" class="flex min-w-0 items-center gap-1.5 text-sm">
        {#if folder}
          <button
            type="button"
            class="shrink-0 rounded-sm text-muted-foreground transition-colors hover:text-foreground"
            onclick={showFolder}>
            {folder}
          </button>
          <ChevronRight size={14} class="shrink-0 text-muted-foreground" />
        {/if}
        <button
          type="button"
          class="min-w-0 truncate rounded-sm font-medium text-foreground"
          title="Rename note (F2)"
          aria-current="page"
          onclick={() => openDialog({ kind: 'renameNote', id: note.id })}>
          {note.title}
        </button>
      </nav>
    {/if}
  </div>

  {#if note}
    <Tabs tabs={viewTabs} active={ui.view} label="View" bordered={false} onchange={setView} />
  {/if}

  <div class="flex h-[51px] flex-[1_1_240px] items-center justify-end gap-2" data-tauri-drag-region>
    {#if note}
      {#if ui.view === 'read'}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            class="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
            <BookOpen size={15} />
            <span>Paper: {paper.name}</span>
            <ChevronDown size={14} />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content class={menuContent} align="end" sideOffset={6}>
              <DropdownMenu.RadioGroup
                value={prefs.paper}
                onValueChange={(value) => setPref('paper', resolvePaper(value, prefs.customPapers).id)}>
                <DropdownMenu.GroupHeading class={menuLabel}>Paper</DropdownMenu.GroupHeading>
                {#each allPapers() as option (option.id)}
                  <DropdownMenu.RadioItem value={option.id} class={menuItem}>
                    {#snippet children({ checked })}
                      <span class="grid w-4 place-items-center text-primary">
                        {#if checked}<Check size={14} />{/if}
                      </span>
                      <span class="flex-1">{option.name}</span>
                    {/snippet}
                  </DropdownMenu.RadioItem>
                {/each}
              </DropdownMenu.RadioGroup>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      {:else if library.saveError}
        <span class="inline-flex items-center gap-1.5 text-[13px] text-destructive" role="status">
          <CircleAlert size={14} />Not saved
        </span>
      {:else}
        <span class="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground" role="status">
          {#if saving}Saving{:else}<Check size={14} />Saved{/if}
        </span>
      {/if}

      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props })}
            <Button {...props} variant="outline" size="sm">Export</Button>
          {/snippet}
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content class={[menuContent, 'w-64']} align="end" sideOffset={6}>
            {#each exports as option (option.kind)}
              {@const Icon = exportIcons[option.kind]}
              <DropdownMenu.Item class={menuItem} onSelect={() => void runExport(option.kind)}>
                <Icon size={15} />
                <span class="flex-1">{option.label}</span>
                {#if option.kind === 'pdf'}
                  <Kbd>{formatShortcut(bindingFor('exportPdf'))}</Kbd>
                {:else if option.hint}
                  <span class="text-xs text-muted-foreground">{option.hint}</span>
                {/if}
              </DropdownMenu.Item>
            {/each}
            <p class="m-0 px-2.5 pt-1.5 pb-1 text-xs text-muted-foreground">
              PDF, HTML and image use {paper.name} paper.
            </p>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          class="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label="Note actions"
          title="Note actions">
          <Ellipsis size={18} />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content class={menuContent} align="end" sideOffset={6}>
            <DropdownMenu.Item class={menuItem} onSelect={() => openDialog({ kind: 'renameNote', id: note.id })}>
              <TextCursorInput size={15} /><span class="flex-1">Rename</span><Kbd>F2</Kbd>
            </DropdownMenu.Item>
            <DropdownMenu.Item class={menuItem} onSelect={() => openDialog({ kind: 'moveNote', id: note.id })}>
              <FolderInput size={15} />Move to a folder
            </DropdownMenu.Item>
            <DropdownMenu.Item class={menuItem} onSelect={() => void duplicateNote(note.id)}>
              <Copy size={15} /><span class="flex-1">Duplicate</span><Kbd>
                {formatShortcut(bindingFor('duplicateNote'))}
              </Kbd>
            </DropdownMenu.Item>
            <DropdownMenu.Item class={menuItem} onSelect={() => openDialog({ kind: 'history', id: note.id })}>
              <History size={15} />Version history
            </DropdownMenu.Item>
            <DropdownMenu.Separator class={menuSeparator} />
            <DropdownMenu.Item class={menuItemDanger} onSelect={() => openDialog({ kind: 'deleteNote', id: note.id })}>
              <Trash2 size={15} />Delete
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    {/if}
  </div>
</header>
