<script lang="ts">
  import ToggleRow from '#lib/components/settings/ToggleRow.svelte'
  import { getPrefs, setPref, WRITING_SIZE } from '#lib/stores/prefs.svelte.ts'

  const prefs = $derived(getPrefs())
</script>

<form aria-label="Writing" class="flex max-w-xl flex-col gap-6" onsubmit={(e) => e.preventDefault()}>
  <label class="flex flex-col gap-2.5 text-[13px] font-medium">
    <span class="flex justify-between">
      <span>Writing text size</span><span class="font-normal text-muted-foreground tabular">
        {prefs.writingSize} px
      </span>
    </span>
    <input
      type="range"
      min={WRITING_SIZE.min}
      max={WRITING_SIZE.max}
      value={prefs.writingSize}
      class="m-0 w-full accent-primary"
      aria-valuetext="{prefs.writingSize} pixels"
      oninput={(event) => setPref('writingSize', Number(event.currentTarget.value))} />
  </label>

  <div class="flex flex-col divide-y divide-border border-y border-border">
    <ToggleRow
      label="Format bar on selection"
      description="Select text to get bold, italic, link and code buttons."
      checked={prefs.formatBar}
      onchange={(v) => setPref('formatBar', v)} />
    <ToggleRow
      label="Check spelling"
      description="Underlines words your system dictionary doesn't know."
      checked={prefs.spellcheck}
      onchange={(v) => setPref('spellcheck', v)} />
    <ToggleRow
      label="Line numbers"
      description="Shows a number beside each line of the source."
      checked={prefs.lineNumbers}
      onchange={(v) => setPref('lineNumbers', v)} />
  </div>

  <p class="m-0 text-[13px] leading-normal text-muted-foreground">
    Notes save as you type. Markdown marks stay visible and hang in the margin, so every line of prose starts on the
    same edge.
  </p>
</form>
