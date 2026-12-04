<script lang="ts">
  import ChoiceGroup from '#lib/components/settings/ChoiceGroup.svelte'
  import PaperEditor from '#lib/components/settings/PaperEditor.svelte'
  import { allPapers, paperStyle } from '#lib/paper.ts'
  import {
    getPrefs,
    MAX_CUSTOM_PAPERS,
    resolvedMode,
    setPref,
    TEXT_SIZE,
    type WindowTheme
  } from '#lib/stores/prefs.svelte.ts'
  import { ui } from '#lib/stores/ui.svelte.ts'
  import Pencil from '@lucide/svelte/icons/pencil'
  import Plus from '@lucide/svelte/icons/plus'
  import { isPaperId, newCustomPaper, type CustomPaper, type LineLength } from '@pencilt/themes'
  import { fontStack, READING_FONTS, WRITING_FONTS } from '@pencilt/ui'
  import Button from '@pencilt/ui/components/Button.svelte'
  import Select from '@pencilt/ui/components/Select.svelte'

  const prefs = $derived(getPrefs())
  const mode = $derived(resolvedMode())

  const themes: { value: WindowTheme; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'system', label: ui.phone ? 'System' : 'Match system' }
  ]

  const lengths: { value: LineLength; label: string }[] = [
    { value: 'narrow', label: 'Narrow' },
    { value: 'book', label: 'Book' },
    { value: 'wide', label: 'Wide' }
  ]

  const sampleFont = { serif: 'var(--font-display)', sans: 'var(--font-sans)', mono: 'var(--font-mono)' }

  let editing = $state<{ paper: CustomPaper; isNew: boolean } | null>(null)
  const full = $derived(prefs.customPapers.length >= MAX_CUSTOM_PAPERS)

  function newId(): CustomPaper['id'] {
    return `custom-${crypto.randomUUID().replaceAll('-', '').slice(0, 12)}`
  }

  function create() {
    const current = prefs.customPapers.find((p) => p.id === prefs.paper)
    const paper = current
      ? { ...current, id: newId(), name: `${current.name} copy`.slice(0, 40) }
      : newCustomPaper(isPaperId(prefs.paper) ? prefs.paper : 'editorial', newId(), 'My paper')
    editing = { paper, isNew: true }
  }

  function edit(id: string) {
    const paper = prefs.customPapers.find((p) => p.id === id)
    if (paper) editing = { paper, isNew: false }
  }
</script>

<div class="flex flex-wrap gap-10">
  <form
    aria-label="Appearance"
    class="flex min-w-0 flex-[1_1_460px] flex-col gap-7"
    onsubmit={(e) => e.preventDefault()}>
    <ChoiceGroup
      legend={ui.phone ? 'Theme' : 'Window'}
      name="theme"
      options={themes}
      value={prefs.theme}
      onchange={(v) => setPref('theme', v)} />

    <fieldset class="m-0 min-w-0 border-0 p-0">
      <legend class="mb-1 p-0 text-sm font-semibold">Paper</legend>
      <p class="mt-0 mb-3 text-[13px] leading-normal text-muted-foreground">
        How your notes look when you read them, and in every PDF or HTML export.
      </p>
      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {#each allPapers() as paper (paper.id)}
          {@const checked = prefs.paper === paper.id}
          {@const colors = paper[mode]}
          {@const custom = !isPaperId(paper.id)}
          <div class="relative min-w-0">
            <label
              class={[
                'flex cursor-pointer flex-col gap-2 rounded-2xl border p-2 transition-colors',
                checked
                  ? 'border-primary bg-accent'
                  : 'border-border bg-card hover:border-[color-mix(in_oklab,var(--muted-foreground)_35%,var(--border))]'
              ]}>
              <span
                class="block h-[72px] overflow-hidden rounded-md p-2.5"
                style="background: {colors.canvas}; color: {colors.ink}; font-family: {sampleFont[paper.sample]}"
                aria-hidden="true">
                <span
                  class="block leading-[1.1]"
                  style="font-size: {paper.sample === 'mono'
                    ? 12
                    : paper.sample === 'sans'
                      ? 14
                      : 15}px; font-weight: {paper.titleWeight === 650 ? 600 : paper.titleWeight}">
                  Aa Title
                </span>
                <span
                  class="mt-1.5 block opacity-80"
                  style="font-size: {paper.sample === 'mono' ? 9 : 10}px; line-height: {paper.sample === 'mono'
                    ? 2
                    : 1.4}">
                  {paper.blurb}
                </span>
              </span>
              <span class={['flex items-center gap-2 text-[13px]', checked && 'font-medium']}>
                <input
                  type="radio"
                  name="paper"
                  value={paper.id}
                  {checked}
                  class="m-0 accent-primary"
                  onchange={() => setPref('paper', paper.id)} />
                <span class="truncate">{paper.name}</span>
              </span>
            </label>
            {#if custom}
              <button
                type="button"
                class={[
                  'absolute top-3.5 right-3.5 grid place-items-center rounded-md bg-background/85 text-foreground shadow-sm hover:bg-background',
                  ui.phone ? 'size-11' : 'size-8'
                ]}
                aria-label="Edit {paper.name}"
                onclick={() => edit(paper.id)}>
                <Pencil size={14} />
              </button>
            {/if}
          </div>
        {/each}
      </div>
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" disabled={full} onclick={create}>
          <Plus size={15} />Make your own paper
        </Button>
        {#if full}
          <span class="text-xs text-muted-foreground">
            You can keep up to {MAX_CUSTOM_PAPERS} papers. Delete one to make another.
          </span>
        {/if}
      </div>
    </fieldset>

    <div class="grid grid-cols-2 gap-4">
      <label class="flex min-w-0 flex-col gap-1.5 text-[13px] font-medium">
        Reading type
        <Select
          options={READING_FONTS.map((f) => ({ value: f.family, label: f.family }))}
          value={prefs.readingFont}
          onchange={(event) => setPref('readingFont', event.currentTarget.value)} />
      </label>
      <label class="flex min-w-0 flex-col gap-1.5 text-[13px] font-medium">
        Writing type
        <Select
          options={WRITING_FONTS.map((f) => ({ value: f.family, label: f.family }))}
          value={prefs.writingFont}
          onchange={(event) => setPref('writingFont', event.currentTarget.value)} />
      </label>
    </div>

    <div class={['grid items-start gap-4', ui.phone ? 'grid-cols-1 gap-6' : 'grid-cols-2']}>
      <label class="flex flex-col gap-2.5 text-[13px] font-medium">
        <span class="flex justify-between">
          <span>Text size</span><span class="font-normal text-muted-foreground tabular">{prefs.textSize} pt</span>
        </span>
        <input
          type="range"
          min={TEXT_SIZE.min}
          max={TEXT_SIZE.max}
          value={prefs.textSize}
          class="m-0 w-full accent-primary"
          aria-valuetext="{prefs.textSize} point"
          oninput={(event) => setPref('textSize', Number(event.currentTarget.value))} />
      </label>
      <ChoiceGroup
        legend="Line length"
        name="line-length"
        options={lengths}
        value={prefs.lineLength}
        size={ui.phone ? 'md' : 'sm'}
        legendClass="text-[13px] font-medium"
        onchange={(v) => setPref('lineLength', v)} />
    </div>
  </form>

  {#if !ui.phone}
    <aside aria-label="Live preview" class="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5">
      <p class="m-0 text-xs font-medium tracking-[0.02em] text-muted-foreground">
        Preview, updates as you change things
      </p>
      <div
        class="flex-1 overflow-hidden rounded-2xl border border-border px-8 pt-8 pb-7 shadow-sm"
        style="{paperStyle()}; background: var(--pp-canvas); color: var(--pp-ink); font-family: var(--pp-font)">
        <p class="m-0 mb-1.5 font-sans text-[11px] tracking-[0.04em]" style="color: var(--pp-mark)">Field notes</p>
        <p class="m-0 mb-3.5 text-[32px] leading-[1.08] font-medium tracking-[-0.02em]">On writing slowly</p>
        <p class="m-0 mb-3.5 leading-relaxed" style="font-size: {Math.round(prefs.textSize * 0.9)}px">
          Most of what I write starts as a mess in a plain file. That is the point. A <b class="font-semibold">
            plain file
          </b> asks nothing of you.
        </p>
        <p class="m-0 mb-4 italic" style="font-size: {Math.round(prefs.textSize * 1.05)}px; line-height: 1.45">
          The page is patient. It will wait while you think.
        </p>
        <p
          class="m-0 border-t pt-3.5 text-xs leading-[1.7]"
          style="border-color: var(--pp-rule); color: var(--pp-mark); font-family: {fontStack(
            prefs.writingFont,
            'writing'
          )}">
          # On writing slowly<br />Most of what I write starts as a **plain file**.
        </p>
      </div>
    </aside>
  {/if}
</div>

{#if editing}
  <PaperEditor paper={editing.paper} isNew={editing.isNew} onclose={() => (editing = null)} />
{/if}
