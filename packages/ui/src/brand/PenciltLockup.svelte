<script lang="ts">
  import PenciltMark from './PenciltMark.svelte'

  interface Props {
    size?: number
    tone?: 'auto' | 'light' | 'dark'
    class?: string
  }

  let { size = 24, tone = 'auto', class: className = '' }: Props = $props()
</script>

<span class={['lockup', className]} data-tone={tone} style:font-size="{size}px">
  <PenciltMark size="1.04em" {tone} />
  <span class="wordmark">pencilt</span>
</span>

<style>
  .lockup {
    display: inline-flex;
    align-items: center;
    gap: 0.32em;
    font-family: var(--font-display);
    font-style: italic;
    font-weight: 500;
    font-variation-settings: 'opsz' 36;
    line-height: 1;
    letter-spacing: -0.015em;
    color: var(--foreground);
    white-space: nowrap;
  }
  .lockup[data-tone='light'] {
    color: #15171c;
  }
  .lockup[data-tone='dark'] {
    color: #e4e6ea;
  }
  .wordmark {
    padding-right: 0.06em;
  }
</style>
