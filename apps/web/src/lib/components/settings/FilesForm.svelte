<script lang="ts">
  import { pickImportFiles } from '#lib/commands.ts'
  import ChoiceGroup from '#lib/components/settings/ChoiceGroup.svelte'
  import { exportAllNotes } from '#lib/export.ts'
  import { shell } from '#lib/platform.ts'
  import { chooseFolder, library, locationLabel } from '#lib/stores/library.svelte.ts'
  import { getPrefs, setPref } from '#lib/stores/prefs.svelte.ts'
  import { toast } from '#lib/stores/toast.svelte.ts'
  import Button from '@pencilt/ui/components/Button.svelte'

  const prefs = $derived(getPrefs())
  const location = $derived(locationLabel())
  const kind = shell()
  let busy = $state(false)

  async function changeFolder() {
    busy = true
    try {
      if (await chooseFolder()) toast('Opened the folder.')
    } catch (err) {
      console.error('[settings]', err)
      toast("Couldn't open that folder. Pick another one.", 'error')
    } finally {
      busy = false
    }
  }

  async function downloadAll() {
    busy = true
    try {
      await exportAllNotes()
    } catch (err) {
      console.error('[settings]', err)
      toast("Couldn't build the download. Try again.", 'error')
    } finally {
      busy = false
    }
  }
</script>

<div class="flex max-w-xl flex-col gap-8">
  <section aria-labelledby="where-heading" class="flex flex-col gap-3">
    <h2 id="where-heading" class="m-0 text-sm font-semibold">Where your notes live</h2>
    <div class="rounded-xl border border-border bg-card p-4">
      <p class="m-0 text-sm font-medium">{location.label}</p>
      <p class="mt-1 mb-0 font-mono text-xs break-all text-muted-foreground">
        {kind === 'web' ? 'Browser storage for app.pencilt.com' : location.detail}
      </p>
      <p class="mt-3 mb-0 text-[13px] leading-normal text-muted-foreground">
        {#if kind === 'desktop'}
          Every note is a plain .md file in this folder. Folders in Pencilt are folders on disk, so other apps can open
          the same files.
        {:else if kind === 'phone-app'}
          Every note is a plain .md file in the Pencilt folder of the Files app.
        {:else}
          Notes stay in this browser and nowhere else. Clearing your browser data deletes them, so download a copy now
          and then.
        {/if}
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      {#if kind === 'desktop'}
        <Button variant="outline" onclick={() => void changeFolder()} disabled={busy}>Choose a different folder</Button>
      {:else}
        <Button variant="outline" onclick={() => void downloadAll()} disabled={busy || library.documents.length === 0}>
          Download all notes
        </Button>
      {/if}
      <Button variant="outline" onclick={pickImportFiles}>Import notes</Button>
    </div>
  </section>

  <ChoiceGroup
    legend="PDF page size"
    name="pdf-size"
    options={[
      { value: 'a4', label: 'A4' },
      { value: 'letter', label: 'US Letter' }
    ]}
    value={prefs.pdfPageSize}
    onchange={(v) => setPref('pdfPageSize', v)} />

  <ChoiceGroup
    legend="PDF margins"
    name="pdf-margin"
    options={[
      { value: 'narrow', label: 'Narrow' },
      { value: 'normal', label: 'Normal' },
      { value: 'wide', label: 'Wide' }
    ]}
    value={prefs.pdfMargin}
    onchange={(v) => setPref('pdfMargin', v)} />
</div>
