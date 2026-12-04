<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements'

  type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'link'
  type Size = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm'

  type Props = {
    variant?: Variant
    size?: Size
    href?: string
    class?: string
    children?: Snippet
    ref?: HTMLElement | null
  } & Omit<HTMLButtonAttributes, 'class'> &
    Omit<HTMLAnchorAttributes, 'class'>

  let {
    variant = 'primary',
    size = 'md',
    href,
    class: className = '',
    children,
    type = 'button',
    disabled,
    ref = $bindable(null),
    ...rest
  }: Props = $props()
</script>

{#if href && !disabled}
  <a bind:this={ref} {href} class={['btn', variant, size, className]} {...rest as HTMLAnchorAttributes}>
    {@render children?.()}
  </a>
{:else}
  <button bind:this={ref} {type} {disabled} class={['btn', variant, size, className]} {...rest as HTMLButtonAttributes}>
    {@render children?.()}
  </button>
{/if}

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 40px;
    padding: 0 16px;
    border: 1px solid transparent;
    border-radius: var(--radius-md, 8px);
    font-family: var(--font-sans);
    font-size: 14px;
    font-weight: 500;
    line-height: 1;
    white-space: nowrap;
    text-decoration: none;
    cursor: pointer;
    user-select: none;
    transition:
      color var(--dur-fast) var(--ease-out-soft),
      background-color var(--dur-fast) var(--ease-out-soft),
      border-color var(--dur-fast) var(--ease-out-soft),
      transform var(--dur-fast) var(--ease-out-soft);
  }
  .btn:active:not(:disabled) {
    transform: translateY(1px);
  }
  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .sm {
    height: 36px;
    padding: 0 12px;
  }
  .lg {
    height: 44px;
    padding: 0 24px;
    font-size: 15px;
  }
  .icon {
    width: 40px;
    padding: 0;
  }
  .icon-sm {
    width: 36px;
    height: 36px;
    padding: 0;
  }
  .primary {
    background: var(--primary);
    color: var(--primary-foreground);
  }
  .primary:hover:not(:disabled) {
    background: color-mix(in oklab, var(--primary) 92%, black);
  }
  .secondary {
    background: var(--secondary);
    color: var(--secondary-foreground);
  }
  .secondary:hover:not(:disabled) {
    background: color-mix(in oklab, var(--secondary) 94%, black);
  }
  .outline {
    background: transparent;
    color: var(--foreground);
    border-color: var(--border);
  }
  .outline:hover:not(:disabled) {
    background: var(--muted);
  }
  .ghost {
    background: transparent;
    color: var(--foreground);
  }
  .ghost:hover:not(:disabled) {
    background: var(--accent);
  }
  .destructive {
    background: var(--destructive);
    color: var(--destructive-foreground);
  }
  .destructive:hover:not(:disabled) {
    background: color-mix(in oklab, var(--destructive) 92%, black);
  }
  .link {
    height: auto;
    padding: 0;
    background: transparent;
    color: var(--primary);
  }
  .link:hover:not(:disabled) {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
</style>
