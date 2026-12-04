<script lang="ts">
  import { getCommands, type Command } from '#lib/commands.ts'
  import CommandGlyph from '#lib/components/ui/CommandGlyph.svelte'
  import { formatShortcut } from '#lib/platform.ts'
  import { folderName, library, notesIn, openNote } from '#lib/stores/library.svelte.ts'
  import { bindingFor } from '#lib/stores/shortcuts.svelte.ts'
  import { closePalette, setPhoneScreen, ui } from '#lib/stores/ui.svelte.ts'
  import FileText from '@lucide/svelte/icons/file-text'
  import Kbd from '@pencilt/ui/components/Kbd.svelte'
  import { Dialog } from 'bits-ui'
  import { tick } from 'svelte'

  type Row =
    | { type: 'command'; id: string; command: Command }
    | { type: 'note'; id: string; noteId: string; title: string; folder: string | null }

  let query = $state('')
  let activeIndex = $state(0)
  let list: HTMLDivElement | undefined = $state()
  let input: HTMLInputElement | undefined = $state()

  const open = $derived(ui.paletteOpen)

  $effect(() => {
    if (open) {
      query = ui.paletteQuery
      activeIndex = 0
    }
  })

  function score(text: string, q: string): number {
    const hay = text.toLowerCase()
    if (!q) return 1
    if (hay.startsWith(q)) return 3
    if (hay.includes(` ${q}`)) return 2
    if (hay.includes(q)) return 1
    let pos = 0
    for (const ch of q) {
      pos = hay.indexOf(ch, pos)
      if (pos === -1) return 0
      pos++
    }
    return 0.5
  }

  const rankedCommands = $derived.by(() => {
    if (!open) return []
    const q = query.trim().toLowerCase()
    const ranked = getCommands()
      .map((command) => ({
        command,
        rank: Math.max(score(command.label, q), score(command.keywords ?? '', q) * 0.8)
      }))
      .filter((r) => r.rank > 0)
      .sort((a, b) => b.rank - a.rank)
    return (q ? ranked : ranked.slice(0, 6)).slice(0, 8)
  })

  const commandRows = $derived(
    rankedCommands.map((r) => ({ type: 'command' as const, id: r.command.id, command: r.command }))
  )

  const bestNoteMatch = $derived.by(() => {
    const q = query.trim().toLowerCase()
    if (!open || !q) return 0
    return notesIn('all').reduce(
      (best, note) => Math.max(best, score(note.title, q) || (note.content.toLowerCase().includes(q) ? 0.5 : 0)),
      0
    )
  })

  const notesFirst = $derived(bestNoteMatch > (rankedCommands[0]?.rank ?? 0))

  const noteRows = $derived.by(() => {
    if (!open) return []
    const q = query.trim().toLowerCase()
    const notes = notesIn('all')
    const matched = q
      ? notes
          .map((note) => ({
            note,
            rank: score(note.title, q) * 2 + (note.content.toLowerCase().includes(q) ? 1 : 0)
          }))
          .filter((r) => r.rank > 0)
          .sort((a, b) => b.rank - a.rank)
          .map((r) => r.note)
      : notes.filter((n) => n.id !== library.activeId)
    return matched.slice(0, q ? 8 : 5).map((note) => ({
      type: 'note' as const,
      id: `note-${note.id}`,
      noteId: note.id,
      title: note.title,
      folder: folderName(note.folderId)
    }))
  })

  const rows = $derived<Row[]>(notesFirst ? [...noteRows, ...commandRows] : [...commandRows, ...noteRows])

  $effect(() => {
    if (activeIndex >= rows.length) activeIndex = Math.max(0, rows.length - 1)
  })

  async function scrollActive() {
    await tick()
    list?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }

  function run(row: Row | undefined) {
    if (!row) return
    closePalette()
    if (row.type === 'command') {
      void row.command.run()
    } else {
      openNote(row.noteId)
      if (ui.phone) setPhoneScreen('note')
    }
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      activeIndex = rows.length ? (activeIndex + 1) % rows.length : 0
      void scrollActive()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      activeIndex = rows.length ? (activeIndex - 1 + rows.length) % rows.length : 0
      void scrollActive()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      run(rows[activeIndex])
    }
  }
</script>

{#snippet commandGroup(offset: number, first: boolean)}
  {#if commandRows.length}
    <p
      class={['m-0 mb-1 px-2.5 text-xs font-medium tracking-[0.02em] text-muted-foreground', first ? 'mt-1' : 'mt-2.5']}
      role="presentation">
      Commands
    </p>
    {#each commandRows as row, index (row.id)}
      {@render option(row, index + offset)}
    {/each}
  {/if}
{/snippet}

{#snippet noteGroup(offset: number, first: boolean)}
  {#if noteRows.length}
    <p
      class={['m-0 mb-1 px-2.5 text-xs font-medium tracking-[0.02em] text-muted-foreground', first ? 'mt-1' : 'mt-2.5']}
      role="presentation">
      {query.trim() ? 'Notes' : 'Recent notes'}
    </p>
    {#each noteRows as row, index (row.id)}
      {@render option(row, index + offset)}
    {/each}
  {/if}
{/snippet}

{#snippet option(row: Row, index: number)}
  {@const selected = index === activeIndex}
  <div
    id="palette-{row.id}"
    role="option"
    tabindex="-1"
    aria-selected={selected}
    class={[
      'flex cursor-default items-center gap-3 rounded-md px-2.5',
      ui.phone ? 'h-12' : 'h-11',
      selected ? 'bg-accent text-accent-foreground' : ''
    ]}
    onmousemove={() => (activeIndex = index)}
    onclick={() => run(row)}
    onkeydown={() => {}}>
    {#if row.type === 'command'}
      <span class={selected ? 'text-primary' : 'text-muted-foreground'}><CommandGlyph icon={row.command.icon} /></span>
      <span class={['min-w-0 flex-1 truncate text-sm', selected && 'font-medium']}>{row.command.label}</span>
      {#if row.command.hint}
        <span class="hidden max-w-[40%] truncate text-xs text-muted-foreground sm:inline">{row.command.hint}</span>
      {/if}
      {#if row.command.shortcut && !ui.phone}
        <Kbd>{formatShortcut(row.command.shortcut)}</Kbd>
      {/if}
    {:else}
      <span class={selected ? 'text-primary' : 'text-muted-foreground'}><FileText size={18} aria-hidden="true" /></span>
      <span class={['min-w-0 flex-1 truncate text-sm', selected && 'font-medium']}>{row.title}</span>
      {#if row.folder}<span class="max-w-[40%] truncate text-xs text-muted-foreground">{row.folder}</span>{/if}
    {/if}
  </div>
{/snippet}

<Dialog.Root
  open={ui.paletteOpen}
  onOpenChange={(next) => {
    if (!next) closePalette()
  }}>
  <Dialog.Portal>
    <Dialog.Overlay
      class="fixed inset-0 z-50 bg-[oklch(0.2_0.02_265/0.4)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 dark:bg-[oklch(0_0_0/0.55)]" />
    <Dialog.Content
      class={ui.phone
        ? 'fixed inset-x-0 bottom-0 z-50 flex max-h-[min(80dvh,640px)] flex-col rounded-t-2xl border border-border bg-popover px-4 pt-2 text-popover-foreground shadow-lg duration-300 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom'
        : 'fixed top-[18vh] left-1/2 z-50 flex max-h-[64vh] w-[calc(100%-32px)] max-w-[600px] -translate-x-1/2 flex-col rounded-2xl border border-border bg-popover p-6 text-popover-foreground shadow-lg duration-300 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.98] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98]'}
      style={ui.phone ? 'padding-bottom: calc(12px + var(--safe-bottom) + var(--keyboard-height))' : undefined}
      onOpenAutoFocus={(event) => {
        event.preventDefault()
        input?.focus()
      }}>
      {#if ui.phone}
        <div class="mx-auto mb-3 h-1 w-9 rounded-full bg-border" aria-hidden="true"></div>
        <div class="mb-3 flex items-center justify-between">
          <Dialog.Title class="m-0 text-lg font-semibold">Search</Dialog.Title>
          <Dialog.Close class="flex h-11 items-center rounded-md px-1 text-[15px] font-medium text-primary">
            Cancel
          </Dialog.Close>
        </div>
      {:else}
        <Dialog.Title class="sr-only">Command palette</Dialog.Title>
      {/if}
      <Dialog.Description class="sr-only">
        Type to search commands and notes. Use the arrow keys to move and Enter to run.
      </Dialog.Description>

      <input
        bind:this={input}
        bind:value={query}
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-controls="palette-results"
        aria-activedescendant={rows[activeIndex] ? `palette-${rows[activeIndex].id}` : undefined}
        aria-autocomplete="list"
        aria-label="Search commands and notes"
        placeholder={ui.phone ? 'Search notes and commands' : 'Type a command or search notes'}
        autocomplete="off"
        spellcheck="false"
        class="h-11 w-full shrink-0 rounded-md border border-input bg-background px-3 text-[15px] text-foreground placeholder:text-muted-foreground focus-visible:border-ring"
        oninput={() => (activeIndex = 0)}
        {onkeydown} />

      <div
        bind:this={list}
        id="palette-results"
        role="listbox"
        aria-label="Results"
        class="scroll-thin mt-3 min-h-0 flex-1 overflow-y-auto">
        {#if notesFirst}
          {@render noteGroup(0, true)}
          {@render commandGroup(noteRows.length, false)}
        {:else}
          {@render commandGroup(0, true)}
          {@render noteGroup(commandRows.length, false)}
        {/if}
        {#if rows.length === 0}
          <p class="m-0 px-2.5 py-6 text-center text-sm text-muted-foreground">
            Nothing matches "{query.trim()}". Try a shorter word.
          </p>
        {/if}
      </div>

      {#if !ui.phone}
        <div class="mt-3 flex shrink-0 gap-4 border-t border-border px-2.5 pt-3 text-xs text-muted-foreground">
          <span>↑↓ move</span><span>↵ run</span><span>esc close</span>
          <span class="ml-auto">Every command, one key: {formatShortcut(bindingFor('palette'))}</span>
        </div>
      {/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
