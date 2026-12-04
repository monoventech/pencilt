<script lang="ts" generics="T extends string">
  interface Tab {
    id: T
    label: string
    controls?: string
  }

  interface Props {
    tabs: Tab[]
    active: T
    label: string
    onchange?: (id: T) => void
    class?: string
    bordered?: boolean
  }

  let { tabs, active, label, onchange, class: className = '', bordered = true }: Props = $props()

  let list: HTMLDivElement | undefined = $state()

  function focusTab(index: number) {
    const buttons = list?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    const count = buttons?.length ?? 0
    if (!buttons || count === 0) return
    const next = buttons[(index + count) % count]
    next?.focus()
    const id = tabs[(index + count) % count]?.id
    if (id) onchange?.(id)
  }

  function onkeydown(event: KeyboardEvent, index: number) {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusTab(index + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusTab(index - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusTab(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusTab(tabs.length - 1)
    }
  }
</script>

<div bind:this={list} role="tablist" aria-label={label} class={['tabs', className, { bordered }]}>
  {#each tabs as tab, index (tab.id)}
    <button
      type="button"
      role="tab"
      id="tab-{tab.id}"
      aria-selected={tab.id === active}
      aria-controls={tab.controls}
      tabindex={tab.id === active ? 0 : -1}
      class="tab"
      onclick={() => onchange?.(tab.id)}
      onkeydown={(event) => onkeydown(event, index)}>
      {tab.label}
    </button>
  {/each}
</div>

<style>
  .tabs {
    display: flex;
    gap: 20px;
  }
  .bordered {
    border-bottom: 1px solid var(--border);
  }
  .tab {
    position: relative;
    margin-bottom: -1px;
    padding: 10px 2px;
    border: none;
    border-radius: var(--radius-sm, 6px);
    background: transparent;
    color: var(--muted-foreground);
    font-family: var(--font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: color var(--dur-fast) var(--ease-out-soft);
  }
  .tab:hover,
  .tab[aria-selected='true'] {
    color: var(--foreground);
  }
  .tab::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 2px;
    background: var(--primary);
    opacity: 0;
    transition: opacity var(--dur-fast) var(--ease-out-soft);
  }
  .tab[aria-selected='true']::after {
    opacity: 1;
  }
</style>
