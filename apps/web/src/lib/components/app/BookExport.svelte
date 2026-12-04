<script lang="ts">
  import ChoiceGroup from '#lib/components/settings/ChoiceGroup.svelte'
  import Modal from '#lib/components/ui/Modal.svelte'
  import { bookChapters, exportFolderBook, type BookFormat } from '#lib/export.ts'
  import { shell } from '#lib/platform.ts'
  import { closeDialog } from '#lib/stores/dialogs.svelte.ts'
  import { folderName } from '#lib/stores/library.svelte.ts'
  import { dismissToast, toast } from '#lib/stores/toast.svelte.ts'
  import Button from '@pencilt/ui/components/Button.svelte'

  let { folderId }: { folderId: string } = $props()

  const name = $derived(folderName(folderId) ?? 'Folder')
  const count = $derived(bookChapters(folderId).length)
  let format = $state<BookFormat>('pdf')
  let busy = $state(false)

  const formats: { value: BookFormat; label: string }[] = [
    { value: 'pdf', label: 'PDF' },
    { value: 'epub', label: 'EPUB' },
    { value: 'html', label: 'HTML' }
  ]
  const hints: Record<BookFormat, string> = {
    pdf: 'A title page, a contents page with page numbers, and each note on a new page.',
    epub: 'An ebook for Apple Books, Kobo and other e-readers.',
    html: 'One web page with a contents list that links to each chapter.'
  }

  async function run() {
    busy = true
    try {
      const saved = await exportFolderBook(folderId, format, () => {
        const id = toast('Building the book.', 'default', 0)
        return () => dismissToast(id)
      })
      if (saved) {
        closeDialog()
        if (shell() !== 'phone-app') toast(`“${name}” saved as a book.`)
      }
    } catch (err) {
      console.error('[export] Book failed:', err)
      toast(`Couldn't export the book. ${err instanceof Error ? err.message : ''}`.trim(), 'error')
    } finally {
      busy = false
    }
  }
</script>

<Modal
  open
  title="Export “{name}” as a book"
  description="Turn the notes in this folder into one PDF, ebook or web page."
  onOpenChange={(open) => !open && closeDialog()}>
  {#if count === 0}
    <p class="m-0 text-sm text-muted-foreground">This folder has no notes yet.</p>
  {:else}
    <div class="flex flex-col gap-4">
      <p class="m-0 text-sm leading-normal">
        {count === 1 ? 'One note becomes one chapter' : `${count} notes become ${count} chapters`}, in title order.
        <span class="text-muted-foreground">Start titles with numbers to choose your own order.</span>
      </p>
      <ChoiceGroup
        legend="Format"
        name="book-format"
        options={formats}
        value={format}
        size="sm"
        legendClass="text-[13px] font-medium"
        onchange={(value) => (format = value)} />
      <p class="m-0 text-xs text-muted-foreground" aria-live="polite">{hints[format]}</p>
    </div>
  {/if}
  {#snippet footer()}
    <Button variant="outline" onclick={closeDialog}>Cancel</Button>
    <Button disabled={busy || count === 0} onclick={() => void run()}>Export book</Button>
  {/snippet}
</Modal>
