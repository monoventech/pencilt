<script lang="ts">
  import { runExport } from '#lib/commands.ts'
  import Editor from '#lib/components/app/Editor.svelte'
  import Reader from '#lib/components/app/Reader.svelte'
  import MarkdownKeys from '#lib/components/phone/MarkdownKeys.svelte'
  import Sheet from '#lib/components/ui/Sheet.svelte'
  import type { ExportKind } from '#lib/export.ts'
  import { allPapers, paperStyle } from '#lib/paper.ts'
  import { isCapacitor, shell } from '#lib/platform.ts'
  import { openDialog } from '#lib/stores/dialogs.svelte.ts'
  import { duplicateNote, folderName, library } from '#lib/stores/library.svelte.ts'
  import { getPrefs, setPref, TEXT_SIZE, type ViewMode } from '#lib/stores/prefs.svelte.ts'
  import { setPhoneScreen, setView, ui } from '#lib/stores/ui.svelte.ts'
  import type { EditorView } from '@codemirror/view'
  import BookMarked from '@lucide/svelte/icons/book-marked'
  import ChevronLeft from '@lucide/svelte/icons/chevron-left'
  import CircleAlert from '@lucide/svelte/icons/circle-alert'
  import Copy from '@lucide/svelte/icons/copy'
  import Ellipsis from '@lucide/svelte/icons/ellipsis'
  import FileCode from '@lucide/svelte/icons/file-code-2'
  import FileDown from '@lucide/svelte/icons/file-down'
  import FolderInput from '@lucide/svelte/icons/folder-input'
  import Hash from '@lucide/svelte/icons/hash'
  import History from '@lucide/svelte/icons/history'
  import Image from '@lucide/svelte/icons/image'
  import ListTree from '@lucide/svelte/icons/list'
  import Share from '@lucide/svelte/icons/share'
  import TextCursorInput from '@lucide/svelte/icons/text-cursor-input'
  import Trash2 from '@lucide/svelte/icons/trash-2'
  import Type from '@lucide/svelte/icons/type'
  import type { EditorInstance } from '@pencilt/editor'
  import { getOutline } from '@pencilt/editor'
  import type { Document } from '@pencilt/storage'
  import { READING_FONTS } from '@pencilt/ui'
  import Select from '@pencilt/ui/components/Select.svelte'
  import Tabs from '@pencilt/ui/components/Tabs.svelte'

  let { note }: { note: Document } = $props()

  const prefs = $derived(getPrefs())
  const folder = $derived(folderName(note.folderId))
  const view = $derived<ViewMode>(ui.view === 'read' ? 'read' : 'write')
  const outline = $derived(getOutline(note.content))

  let editorView = $state.raw<EditorView | null>(null)
  let version = $state(0)
  let focused = $state(false)
  let scroller = $state<HTMLElement | null>(null)
  let progress = $state({ ratio: 0, section: null as string | null, minutesLeft: 0 })
  let sheet = $state<'outline' | 'type' | 'share' | 'more' | null>(null)

  const tabs: { id: ViewMode; label: string; controls: string }[] = [
    { id: 'write', label: 'Write', controls: 'phone-surface' },
    { id: 'read', label: 'Read', controls: 'phone-surface' }
  ]

  function oninstance(instance: EditorInstance | null) {
    editorView = instance?.view ?? null
  }

  $effect(() => {
    const view = editorView
    if (!view) return
    const onFocus = () => (focused = true)
    const onBlur = () => (focused = false)
    view.contentDOM.addEventListener('focus', onFocus)
    view.contentDOM.addEventListener('blur', onBlur)
    return () => {
      view.contentDOM.removeEventListener('focus', onFocus)
      view.contentDOM.removeEventListener('blur', onBlur)
    }
  })

  $effect(() => {
    if (isCapacitor() || !window.visualViewport) return
    const viewport = window.visualViewport
    const update = () => {
      const keyboard = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      document.documentElement.style.setProperty('--keyboard-height', `${keyboard}px`)
    }
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      document.documentElement.style.setProperty('--keyboard-height', '0px')
    }
  })

  function jumpTo(id: string) {
    sheet = null
    scroller?.querySelector(`[id="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const exports: { kind: ExportKind; label: string; icon: typeof FileDown }[] = [
    { kind: 'pdf', label: 'Export as PDF', icon: FileDown },
    { kind: 'html', label: 'Export as HTML', icon: FileCode },
    { kind: 'markdown', label: 'Export as Markdown', icon: Hash },
    { kind: 'image', label: shell() === 'phone-app' ? 'Share as image' : 'Export as image', icon: Image },
    { kind: 'epub', label: 'Export as EPUB', icon: BookMarked }
  ]

  function exportAs(kind: ExportKind) {
    sheet = null
    void runExport(kind)
  }
</script>

<div
  class="flex h-dvh flex-col"
  style="{paperStyle(Math.min(prefs.textSize, 19))}; background: {view === 'read'
    ? 'var(--pp-canvas)'
    : 'var(--paper)'}">
  <header
    class={[
      'flex shrink-0 items-end justify-between gap-2 border-b border-border pr-2 pl-2',
      view === 'read' && 'bg-background'
    ]}
    style="padding-top: calc(var(--safe-top) + 8px)">
    <button
      type="button"
      class="flex h-11 min-w-0 items-center gap-1 rounded-md pr-2 text-[15px]"
      onclick={() => setPhoneScreen('library')}>
      <ChevronLeft size={20} class="shrink-0" />
      <span class="truncate">{folder ?? 'Notes'}</span>
    </button>
    <div class="flex items-end gap-1">
      {#if library.saveError}
        <span class="mb-3 inline-flex shrink-0 items-center gap-1 text-[13px] text-destructive" role="status">
          <CircleAlert size={14} />Not saved
        </span>
      {/if}
      <Tabs {tabs} active={view} label="View" bordered={false} onchange={setView} />
      <button
        type="button"
        class="mb-0.5 grid size-11 place-items-center rounded-md text-muted-foreground"
        aria-label="Note actions"
        onclick={() => (sheet = 'more')}>
        <Ellipsis size={20} />
      </button>
    </div>
  </header>

  <main id="phone-surface" aria-labelledby="tab-{view}" class="relative min-h-0 flex-1">
    {#if view === 'write'}
      <div class="h-full" style="padding-bottom: {focused ? 'calc(52px + var(--keyboard-height))' : '0px'}">
        <Editor {note} mode="compact" {oninstance} onupdate={() => version++} />
      </div>
      {#if focused && editorView}
        <MarkdownKeys view={editorView} {version} ondone={() => editorView?.contentDOM.blur()} />
      {/if}
    {:else}
      <Reader {note} variant="phone" bind:scroller onprogress={(next) => (progress = next)} />
    {/if}
  </main>

  {#if view === 'read'}
    <div class="relative shrink-0 border-t border-border bg-background" style="padding-bottom: var(--safe-bottom)">
      <div
        class="absolute -top-px left-0 h-0.5 bg-primary transition-[width] duration-150"
        style="width: {Math.round(progress.ratio * 100)}%"
        role="progressbar"
        aria-label="Reading progress"
        aria-valuenow={Math.round(progress.ratio * 100)}
        aria-valuemin={0}
        aria-valuemax={100}>
      </div>
      <div class="flex h-14 items-center gap-1 px-2">
        <button
          type="button"
          class="grid size-11 place-items-center rounded-md disabled:opacity-40"
          aria-label="On this page"
          disabled={outline.length === 0}
          onclick={() => (sheet = 'outline')}>
          <ListTree size={20} />
        </button>
        <p class="m-0 min-w-0 flex-1 truncate text-center text-[13px] text-muted-foreground">
          {progress.section ?? note.title} · {progress.minutesLeft > 0
            ? `${progress.minutesLeft} min left`
            : 'End of note'}
        </p>
        <button
          type="button"
          class="grid size-11 place-items-center rounded-md"
          aria-label="Type settings"
          onclick={() => (sheet = 'type')}>
          <Type size={20} />
        </button>
        <button
          type="button"
          class="grid size-11 place-items-center rounded-md"
          aria-label="Export or share"
          onclick={() => (sheet = 'share')}>
          <Share size={20} />
        </button>
      </div>
    </div>
  {/if}
</div>

<Sheet open={sheet === 'outline'} title="On this page" onOpenChange={(open) => !open && (sheet = null)}>
  <ul class="m-0 list-none p-0">
    {#each outline as item (item.id)}
      <li>
        <button
          type="button"
          class="flex min-h-11 w-full items-center rounded-md px-2 text-left text-[15px] hover:bg-accent"
          style="padding-left: {8 + (item.level - 1) * 16}px"
          onclick={() => jumpTo(item.id)}>
          {item.text}
        </button>
      </li>
    {/each}
  </ul>
</Sheet>

<Sheet open={sheet === 'type'} title="Type" onOpenChange={(open) => !open && (sheet = null)}>
  <div class="flex flex-col gap-6 pb-2">
    <label class="flex flex-col gap-2.5 text-[13px] font-medium">
      <span class="flex justify-between">
        <span>Text size</span><span class="font-normal text-muted-foreground tabular">{prefs.textSize} pt</span>
      </span>
      <input
        type="range"
        min={TEXT_SIZE.min}
        max={TEXT_SIZE.max}
        value={prefs.textSize}
        class="w-full accent-primary"
        oninput={(event) => setPref('textSize', Number(event.currentTarget.value))} />
    </label>
    <fieldset class="m-0 border-0 p-0">
      <legend class="mb-2.5 p-0 text-[13px] font-medium">Paper</legend>
      <div class="grid grid-cols-2 gap-2">
        {#each allPapers() as option (option.id)}
          <label
            class={[
              'flex h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3 text-sm',
              prefs.paper === option.id ? 'border-primary bg-accent font-medium' : 'border-border bg-card'
            ]}>
            <input
              type="radio"
              name="phone-paper"
              class="m-0 accent-primary"
              checked={prefs.paper === option.id}
              onchange={() => setPref('paper', option.id)} />{option.name}
          </label>
        {/each}
      </div>
    </fieldset>
    <label class="flex flex-col gap-1.5 text-[13px] font-medium">
      Reading type
      <Select
        options={READING_FONTS.map((f) => ({ value: f.family, label: f.family }))}
        value={prefs.readingFont}
        onchange={(event) => setPref('readingFont', event.currentTarget.value)} />
    </label>
  </div>
</Sheet>

<Sheet open={sheet === 'share'} title="Export" onOpenChange={(open) => !open && (sheet = null)}>
  <ul class="m-0 list-none p-0">
    {#each exports as option (option.kind)}
      {@const Icon = option.icon}
      <li>
        <button
          type="button"
          class="flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] hover:bg-accent"
          onclick={() => exportAs(option.kind)}>
          <Icon size={19} class="text-muted-foreground" />{option.label}
        </button>
      </li>
    {/each}
  </ul>
</Sheet>

<Sheet open={sheet === 'more'} title={note.title} onOpenChange={(open) => !open && (sheet = null)}>
  <ul class="m-0 list-none p-0">
    <li>
      <button
        type="button"
        class="flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] hover:bg-accent"
        onclick={() => {
          sheet = null
          openDialog({ kind: 'renameNote', id: note.id })
        }}>
        <TextCursorInput size={19} class="text-muted-foreground" />Rename
      </button>
    </li>
    <li>
      <button
        type="button"
        class="flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] hover:bg-accent"
        onclick={() => {
          sheet = null
          openDialog({ kind: 'moveNote', id: note.id })
        }}>
        <FolderInput size={19} class="text-muted-foreground" />Move to a folder
      </button>
    </li>
    <li>
      <button
        type="button"
        class="flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] hover:bg-accent"
        onclick={() => {
          sheet = null
          void duplicateNote(note.id)
        }}>
        <Copy size={19} class="text-muted-foreground" />Duplicate
      </button>
    </li>
    <li>
      <button
        type="button"
        class="flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] hover:bg-accent"
        onclick={() => {
          sheet = null
          openDialog({ kind: 'history', id: note.id })
        }}>
        <History size={19} class="text-muted-foreground" />Version history
      </button>
    </li>
    <li>
      <button
        type="button"
        class="flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] hover:bg-accent"
        onclick={() => (sheet = 'share')}>
        <Share size={19} class="text-muted-foreground" />Export or share
      </button>
    </li>
    <li>
      <button
        type="button"
        class="flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] text-destructive hover:bg-accent"
        onclick={() => {
          sheet = null
          openDialog({ kind: 'deleteNote', id: note.id })
        }}>
        <Trash2 size={19} />Delete
      </button>
    </li>
  </ul>
</Sheet>
