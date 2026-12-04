<script lang="ts">
  import { Dialog } from 'bits-ui'
  import type { Snippet } from 'svelte'

  interface Props {
    open: boolean
    title: string
    onOpenChange?: (open: boolean) => void
    children?: Snippet
  }

  let { open = $bindable(false), title, onOpenChange, children }: Props = $props()
</script>

<Dialog.Root bind:open {onOpenChange}>
  <Dialog.Portal>
    <Dialog.Overlay
      class="fixed inset-0 z-50 bg-[oklch(0.2_0.02_265/0.4)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 dark:bg-[oklch(0_0_0/0.55)]" />
    <Dialog.Content
      class="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-2xl border border-border bg-popover px-4 pt-2 text-popover-foreground shadow-lg duration-300 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom"
      style="padding-bottom: calc(16px + var(--safe-bottom))">
      <div class="mx-auto mb-3 h-1 w-9 rounded-full bg-border" aria-hidden="true"></div>
      <div class="mb-2 flex items-center justify-between">
        <Dialog.Title class="m-0 text-lg font-semibold">{title}</Dialog.Title>
        <Dialog.Close class="flex h-11 items-center rounded-md px-1 text-[15px] font-medium text-primary">
          Done
        </Dialog.Close>
      </div>
      <div class="scroll-thin min-h-0 overflow-y-auto">
        {@render children?.()}
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
