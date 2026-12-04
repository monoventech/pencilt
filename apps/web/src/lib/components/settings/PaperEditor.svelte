<script lang="ts">
  import ChoiceGroup from '#lib/components/settings/ChoiceGroup.svelte'
  import Modal from '#lib/components/ui/Modal.svelte'
  import { deleteCustomPaper, saveCustomPaper } from '#lib/stores/prefs.svelte.ts'
  import { toast } from '#lib/stores/toast.svelte.ts'
  import { ui } from '#lib/stores/ui.svelte.ts'
  import { parseMarkdown, renderPreview } from '@pencilt/editor'
  import {
    customPaper,
    newCustomPaper,
    PAPERS,
    paperVars,
    sanitizeCustomPaper,
    varsToStyle,
    type ColorMode,
    type CustomColors,
    type CustomPaper,
    type PaperId
  } from '@pencilt/themes'
  import { fontStack, loadFont, READING_FONTS } from '@pencilt/ui'
  import Button from '@pencilt/ui/components/Button.svelte'
  import Select from '@pencilt/ui/components/Select.svelte'
  import { untrack } from 'svelte'

  let { paper, isNew, onclose }: { paper: CustomPaper; isNew: boolean; onclose: () => void } = $props()

  const SAMPLE = `# A quiet page

Two asterisks make a word **lean in**, and a [link](https://pencilt.com) looks like this.

Every note stays a plain file you own, set on the paper you choose.

> The page is patient.`

  const fonts = READING_FONTS.map((font) => font.family)
  const modes: { mode: ColorMode; label: string }[] = [
    { mode: 'light', label: 'Light' },
    { mode: 'dark', label: 'Dark' }
  ]
  const colorFields: { key: keyof CustomColors; label: string }[] = [
    { key: 'canvas', label: 'Page' },
    { key: 'ink', label: 'Text' },
    { key: 'accent', label: 'Accent' }
  ]

  let draft = $state<CustomPaper>(untrack(() => copy(paper)))
  let confirmDelete = $state(false)
  const built = $derived(customPaper(draft))

  $effect(() => loadFont(draft.readingFont))

  function copy(source: CustomPaper): CustomPaper {
    return { ...source, light: { ...source.light }, dark: { ...source.dark } }
  }

  function rebase(base: string) {
    draft = newCustomPaper(base as PaperId, draft.id, draft.name)
  }

  function luminance(hex: string): number {
    const value = Number.parseInt(hex.slice(1), 16)
    const [r, g, b] = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => {
      const c = channel / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }) as [number, number, number]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  function contrast(a: string, b: string): number {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
    return (light + 0.05) / (dark + 0.05)
  }

  function previewStyle(mode: ColorMode): string {
    const vars = paperVars(built, mode, { textSize: 15, lineLength: 'narrow', fontStack: fontStack(draft.readingFont) })
    return `${varsToStyle(vars)}; background: var(--pp-canvas); color: var(--pp-ink)`
  }

  function sample(node: HTMLElement) {
    renderPreview(parseMarkdown(SAMPLE), node)
  }

  function save(event: SubmitEvent) {
    event.preventDefault()
    const clean = sanitizeCustomPaper(draft, fonts)
    if (!clean) {
      toast("Couldn't save this paper. Check the colours and try again.", 'error')
      return
    }
    saveCustomPaper(clean)
    toast(`Saved “${clean.name}” and switched to it.`)
    onclose()
  }

  function remove() {
    if (!confirmDelete) {
      confirmDelete = true
      return
    }
    deleteCustomPaper(paper.id)
    toast(`Deleted “${paper.name}”.`)
    onclose()
  }
</script>

<Modal
  open
  title={isNew ? 'New paper' : `Edit “${paper.name}”`}
  description="Start from one of the four papers, then change the type, spacing and colours."
  maxWidth={ui.phone ? 448 : 820}
  onOpenChange={(open) => !open && onclose()}>
  <form
    id="paper-form"
    onsubmit={save}
    class={['grid gap-6', ui.phone ? 'grid-cols-1' : 'grid-cols-[minmax(0,1fr)_minmax(0,1fr)]']}>
    <div class="flex min-w-0 flex-col gap-5">
      <label class="flex flex-col gap-1.5 text-[13px] font-medium">
        Name
        <input
          bind:value={draft.name}
          type="text"
          required
          maxlength="40"
          autocomplete="off"
          class="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal text-foreground focus-visible:border-ring" />
      </label>
      <label class="flex flex-col gap-1.5 text-[13px] font-medium">
        Start from
        <Select
          options={PAPERS.map((p) => ({ value: p.id, label: p.name }))}
          value={draft.base}
          onchange={(event) => rebase(event.currentTarget.value)} />
        <span class="text-xs font-normal text-muted-foreground">
          Switching brings in that paper's type and colours.
        </span>
      </label>
      <label class="flex flex-col gap-1.5 text-[13px] font-medium">
        Reading type
        <Select
          options={fonts.map((family) => ({ value: family, label: family }))}
          value={draft.readingFont}
          onchange={(event) => (draft.readingFont = event.currentTarget.value)} />
      </label>
      <ChoiceGroup
        legend="Line spacing"
        name="paper-spacing"
        options={[
          { value: 'snug', label: 'Snug' },
          { value: 'normal', label: 'Normal' },
          { value: 'airy', label: 'Airy' }
        ]}
        value={draft.spacing}
        size="sm"
        legendClass="text-[13px] font-medium"
        onchange={(value) => (draft.spacing = value)} />
      <ChoiceGroup
        legend="Paragraphs"
        name="paper-paragraphs"
        options={[
          { value: 'spaced', label: 'Spaced' },
          { value: 'indented', label: 'Indented' }
        ]}
        value={draft.paragraphs}
        size="sm"
        legendClass="text-[13px] font-medium"
        onchange={(value) => (draft.paragraphs = value)} />
      {#each modes as { mode, label } (mode)}
        <fieldset class="m-0 min-w-0 border-0 p-0">
          <legend class="mb-2 p-0 text-[13px] font-medium">{label} colours</legend>
          <div class="grid grid-cols-3 gap-2">
            {#each colorFields as field (field.key)}
              <label class="flex flex-col gap-1 text-xs text-muted-foreground">
                {field.label}
                <input
                  type="color"
                  bind:value={draft[mode][field.key]}
                  aria-label="{label} {field.label.toLowerCase()} colour"
                  class="h-10 w-full cursor-pointer rounded-md border border-input bg-background p-1" />
              </label>
            {/each}
          </div>
          {#if contrast(draft[mode].ink, draft[mode].canvas) < 4.5}
            <p class="m-0 mt-2 text-xs text-destructive" role="status">
              The text and page colours are too close to read comfortably.
            </p>
          {/if}
        </fieldset>
      {/each}
    </div>
    <section aria-label="Preview" class="flex min-w-0 flex-col gap-3">
      {#each modes as { mode, label } (mode)}
        <div class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-muted-foreground">{label}</span>
          <div
            class="pencilt-paper overflow-hidden rounded-xl border border-border px-5 pt-5 pb-3"
            style={previewStyle(mode)}
            use:sample>
          </div>
        </div>
      {/each}
    </section>
  </form>
  {#snippet footer()}
    {#if !isNew}
      <Button variant={confirmDelete ? 'destructive' : 'outline'} class="mr-auto" onclick={remove}>
        {confirmDelete ? 'Delete for good' : 'Delete paper'}
      </Button>
    {/if}
    <Button variant="outline" onclick={onclose}>Cancel</Button>
    <Button type="submit" form="paper-form">Save paper</Button>
  {/snippet}
</Modal>
