<script lang="ts">
  import type { Snippet } from 'svelte'

  let { children, class: className = '' }: { children?: Snippet; class?: string } = $props()
</script>

<kbd class={['kbd', className]}>{@render children?.()}</kbd>

<style>
  .kbd {
    display: inline-flex;
    align-items: center;
    padding: 2px 6px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm, 6px);
    background: var(--card);
    color: var(--muted-foreground);
    font-family: var(--font-mono);
    font-size: 11px;
    line-height: 1.4;
    white-space: nowrap;
  }
</style>
