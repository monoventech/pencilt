<script lang="ts">
  import { Dialog } from 'bits-ui'
  import type { Snippet } from 'svelte'

  interface Props {
    open: boolean
    title: string
    description?: string
    maxWidth?: number
    hideTitle?: boolean
    onOpenChange?: (open: boolean) => void
    children?: Snippet
    footer?: Snippet
    class?: string
  }

  let {
    open = $bindable(false),
    title,
    description,
    maxWidth = 448,
    hideTitle = false,
    onOpenChange,
    children,
    footer,
    class: className = ''
  }: Props = $props()
</script>

<Dialog.Root bind:open {onOpenChange}>
  <Dialog.Portal>
    <Dialog.Overlay
      class="fixed inset-0 z-50 bg-[oklch(0.2_0.02_265/0.4)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 dark:bg-[oklch(0_0_0/0.55)]" />
    <Dialog.Content
      class={[
        'fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-48px)] w-[calc(100%-32px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-popover p-6 text-popover-foreground shadow-lg duration-300 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.98] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98]',
        className
      ]}
      style="max-width: {maxWidth}px">
      <Dialog.Title class={hideTitle ? 'sr-only' : 'm-0 text-xl leading-tight font-semibold'}>{title}</Dialog.Title>
      {#if description}
        <Dialog.Description class="mt-2 mb-0 text-sm leading-normal text-muted-foreground">
          {description}
        </Dialog.Description>
      {/if}
      {#if children}
        <div class={hideTitle ? '' : 'mt-4'}>{@render children()}</div>
      {/if}
      {#if footer}
        <div class="mt-6 flex flex-wrap justify-end gap-2">{@render footer()}</div>
      {/if}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
