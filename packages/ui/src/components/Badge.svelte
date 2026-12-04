<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    variant?: 'default' | 'accent' | 'outline' | 'success'
    class?: string
    children?: Snippet
  }

  let { variant = 'default', class: className = '', children }: Props = $props()
</script>

<span class={['badge', variant, className]}>{@render children?.()}</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    width: fit-content;
    padding: 2px 8px;
    border-radius: var(--radius-md, 8px);
    font-family: var(--font-sans);
    font-size: 12px;
    font-weight: 500;
    line-height: 1.4;
    letter-spacing: 0.02em;
    white-space: nowrap;
  }
  .default {
    background: var(--muted);
    color: var(--muted-foreground);
  }
  .accent {
    background: color-mix(in oklab, var(--primary) 12%, transparent);
    color: var(--primary);
  }
  .success {
    background: color-mix(in oklab, var(--success) 14%, transparent);
    color: color-mix(in oklab, var(--success) 70%, var(--foreground));
  }
  .outline {
    border: 1px solid var(--border);
    color: var(--foreground);
  }
</style>
