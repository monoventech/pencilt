<script lang="ts">
  import BookExport from '#lib/components/app/BookExport.svelte'
  import VersionHistory from '#lib/components/app/VersionHistory.svelte'
  import Modal from '#lib/components/ui/Modal.svelte'
  import { shell } from '#lib/platform.ts'
  import { closeDialog, getDialog } from '#lib/stores/dialogs.svelte.ts'
  import {
    createFolder,
    deleteFolder,
    deleteNote,
    folderCount,
    folderTree,
    library,
    moveNote,
    renameFolder,
    renameNote,
    setFolderFilter
  } from '#lib/stores/library.svelte.ts'
  import { toast } from '#lib/stores/toast.svelte.ts'
  import Check from '@lucide/svelte/icons/check'
  import Folder from '@lucide/svelte/icons/folder'
  import Button from '@pencilt/ui/components/Button.svelte'

  const dialog = $derived(getDialog())
  const note = $derived(
    dialog &&
      'id' in dialog &&
      (dialog.kind === 'renameNote' || dialog.kind === 'moveNote' || dialog.kind === 'deleteNote')
      ? library.documents.find((d) => d.id === dialog.id)
      : undefined
  )
  const folder = $derived(
    dialog && 'id' in dialog && (dialog.kind === 'renameFolder' || dialog.kind === 'deleteFolder')
      ? library.folders.find((f) => f.id === dialog.id)
      : undefined
  )

  let name = $state('')
  let busy = $state(false)
  let input: HTMLInputElement | undefined = $state()

  $effect(() => {
    if (!dialog) return
    if (dialog.kind === 'renameNote') name = note?.title ?? ''
    else if (dialog.kind === 'renameFolder') name = folder?.name ?? ''
    else if (dialog.kind === 'newFolder') name = ''
    busy = false
    queueMicrotask(() => input?.select())
  })

  async function attempt(action: () => Promise<unknown>, failure: string) {
    busy = true
    try {
      await action()
      closeDialog()
    } catch (err) {
      console.error('[dialog]', err)
      toast(`${failure} ${err instanceof Error ? err.message : ''}`.trim(), 'error')
      busy = false
    }
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!dialog || busy) return
    const value = name.trim()
    if (dialog.kind === 'renameNote' && note) {
      if (!value) return
      void attempt(() => renameNote(note.id, value), "Couldn't rename the note.")
    } else if (dialog.kind === 'renameFolder' && folder) {
      if (!value) return
      void attempt(() => renameFolder(folder.id, value), "Couldn't rename the folder.")
    } else if (dialog.kind === 'newFolder') {
      void attempt(async () => {
        const created = await createFolder(value || 'New folder', dialog.parentId)
        setFolderFilter(created.id)
      }, "Couldn't create the folder.")
    }
  }

  const isNameDialog = $derived(
    dialog?.kind === 'renameNote' || dialog?.kind === 'renameFolder' || dialog?.kind === 'newFolder'
  )
  const nameTitle = $derived(
    dialog?.kind === 'renameNote' ? 'Rename note' : dialog?.kind === 'renameFolder' ? 'Rename folder' : 'New folder'
  )
  const nameLabel = $derived(dialog?.kind === 'renameNote' ? 'Note name' : 'Folder name')
</script>

{#if isNameDialog}
  <Modal
    open
    title={nameTitle}
    description={dialog?.kind === 'renameNote' && shell() !== 'web' ? 'This also renames the .md file.' : undefined}
    onOpenChange={(open) => !open && closeDialog()}>
    <form id="name-form" onsubmit={submit}>
      <label class="flex flex-col gap-1.5 text-[13px] font-medium" for="dialog-name">{nameLabel}</label>
      <input
        bind:this={input}
        bind:value={name}
        id="dialog-name"
        type="text"
        required={dialog?.kind !== 'newFolder'}
        maxlength="120"
        autocomplete="off"
        placeholder={dialog?.kind === 'newFolder' ? 'New folder' : undefined}
        class="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:border-ring" />
    </form>
    {#snippet footer()}
      <Button variant="outline" onclick={closeDialog}>Cancel</Button>
      <Button type="submit" form="name-form" disabled={busy}>
        {dialog?.kind === 'newFolder' ? 'Create folder' : 'Rename'}
      </Button>
    {/snippet}
  </Modal>
{:else if dialog?.kind === 'moveNote' && note}
  <Modal open title="Move “{note.title}”" maxWidth={420} onOpenChange={(open) => !open && closeDialog()}>
    <ul class="m-0 flex max-h-72 list-none flex-col gap-0.5 overflow-y-auto p-0" aria-label="Folders">
      {#each [{ id: null, name: 'Top level', depth: 0 }, ...folderTree().map( (r) => ({ id: r.folder.id, name: r.folder.name, depth: r.depth + 1 }) )] as option (option.id ?? 'root')}
        {@const current = (note.folderId ?? null) === option.id}
        <li>
          <button
            type="button"
            class="flex h-11 w-full items-center gap-2.5 rounded-md pr-3 text-left text-sm hover:bg-accent disabled:opacity-60"
            style="padding-left: {10 + option.depth * 16}px"
            disabled={busy || current}
            onclick={() => void attempt(() => moveNote(note.id, option.id), "Couldn't move the note.")}>
            <Folder size={16} class="text-muted-foreground" />
            <span class="flex-1 truncate">{option.name}</span>
            {#if current}<Check size={15} class="text-primary" /><span class="sr-only">Current folder</span>{/if}
          </button>
        </li>
      {/each}
    </ul>
    {#snippet footer()}
      <Button variant="outline" onclick={closeDialog}>Cancel</Button>
    {/snippet}
  </Modal>
{:else if dialog?.kind === 'deleteNote' && note}
  <Modal
    open
    title="Delete “{note.title}”?"
    description="This deletes the note. It can't be undone."
    onOpenChange={(open) => !open && closeDialog()}>
    {#snippet footer()}
      <Button variant="outline" onclick={closeDialog}>Keep it</Button>
      <Button
        variant="destructive"
        disabled={busy}
        onclick={() => void attempt(() => deleteNote(note.id), "Couldn't delete the note.")}>
        Delete note
      </Button>
    {/snippet}
  </Modal>
{:else if dialog?.kind === 'deleteFolder' && folder}
  {@const count = folderCount(folder.id)}
  <Modal
    open
    title="Delete the “{folder.name}” folder?"
    description={count
      ? `Its ${count === 1 ? 'note moves' : `${count} notes move`} up a level. No notes are deleted.`
      : 'The folder is empty.'}
    onOpenChange={(open) => !open && closeDialog()}>
    {#snippet footer()}
      <Button variant="outline" onclick={closeDialog}>Keep it</Button>
      <Button
        variant="destructive"
        disabled={busy}
        onclick={() => void attempt(() => deleteFolder(folder.id), "Couldn't delete the folder.")}>
        Delete folder
      </Button>
    {/snippet}
  </Modal>
{:else if dialog?.kind === 'history'}
  <VersionHistory noteId={dialog.id} />
{:else if dialog?.kind === 'exportBook'}
  <BookExport folderId={dialog.folderId} />
{/if}
