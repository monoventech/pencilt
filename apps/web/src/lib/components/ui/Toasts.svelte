<script lang="ts">
  import { dismissToast, getToasts } from '#lib/stores/toast.svelte.ts'
  import X from '@lucide/svelte/icons/x'

  const toasts = $derived(getToasts())
</script>

<div
  class="pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4"
  style="bottom: calc(24px + var(--safe-bottom) + var(--keyboard-height))"
  aria-live="polite"
  role="status">
  {#each toasts as item (item.id)}
    <div
      class={[
        'pointer-events-auto flex max-w-md animate-in items-center gap-3 rounded-xl border bg-popover py-2 pr-2 pl-4 text-sm text-popover-foreground shadow-md fade-in-0 slide-in-from-bottom-2',
        item.tone === 'error' ? 'border-destructive/40' : 'border-border'
      ]}>
      <span class={item.tone === 'error' ? 'text-destructive' : ''}>{item.message}</span>
      <button
        type="button"
        class="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent"
        aria-label="Dismiss"
        onclick={() => dismissToast(item.id)}>
        <X size={14} />
      </button>
    </div>
  {/each}
</div>
