<script lang="ts">
  import { formatShortcut } from '#lib/platform.ts'
  import Bold from '@lucide/svelte/icons/bold'
  import Code from '@lucide/svelte/icons/code'
  import Italic from '@lucide/svelte/icons/italic'
  import Link from '@lucide/svelte/icons/link'
  import Strikethrough from '@lucide/svelte/icons/strikethrough'
  import type { EditorView } from '@codemirror/view'
  import { isInlineActive, runFormat, type FormatCommand } from '@pencilt/editor'

  interface Props {
    view: EditorView
    from: number
    to: number
  }

  let { view, from, to }: Props = $props()

  const buttons: { command: FormatCommand; label: string; shortcut: string; icon: typeof Bold }[] = [
    { command: 'bold', label: 'Bold', shortcut: 'mod+b', icon: Bold },
    { command: 'italic', label: 'Italic', shortcut: 'mod+i', icon: Italic },
    { command: 'strikethrough', label: 'Strikethrough', shortcut: 'mod+shift+x', icon: Strikethrough },
    { command: 'link', label: 'Link', shortcut: 'mod+k', icon: Link },
    { command: 'code', label: 'Inline code', shortcut: 'mod+e', icon: Code }
  ]

  let hovered = $state<string | null>(null)
  let tick = $state(0)

  const position = $derived.by(() => {
    void tick
    const start = view.coordsAtPos(from)
    const end = view.coordsAtPos(to)
    if (!start || !end) return null
    const top = Math.min(start.top, end.top)
    const left = start.top === end.top ? (start.left + end.right) / 2 : start.left + 60
    return { top: Math.max(8, top - 52), left: Math.max(8, Math.min(window.innerWidth - 300, left - 120)) }
  })

  const active = $derived.by(() => {
    void tick
    return buttons.find((b) => b.command !== 'link' && isInlineActive(view.state, b.command))?.command ?? null
  })

  const hint = $derived(buttons.find((b) => b.command === (hovered ?? active))?.shortcut ?? null)

  $effect(() => {
    const scroller = view.scrollDOM
    const update = () => tick++
    scroller.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      scroller.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  })

  function apply(command: FormatCommand) {
    runFormat(view, command)
    tick++
  }
</script>

{#if position}
  <div
    role="toolbar"
    aria-label="Format selection"
    class="fixed z-40 flex animate-in items-center gap-0.5 rounded-2xl border border-border bg-popover p-1 text-popover-foreground shadow-md fade-in-0 zoom-in-[0.98]"
    style="top: {position.top}px; left: {position.left}px">
    {#each buttons as button (button.command)}
      {@const Icon = button.icon}
      <button
        type="button"
        tabindex="-1"
        aria-label={button.label}
        aria-pressed={active === button.command}
        title="{button.label} ({formatShortcut(button.shortcut)})"
        class={[
          'grid size-8 place-items-center rounded-md transition-colors',
          active === button.command ? 'bg-accent text-primary' : 'hover:bg-accent'
        ]}
        onmousedown={(event) => event.preventDefault()}
        onmouseenter={() => (hovered = button.command)}
        onmouseleave={() => (hovered = null)}
        onclick={() => apply(button.command)}>
        <Icon size={16} />
      </button>
    {/each}
    {#if hint}
      <span class="mx-1 h-[18px] w-px bg-border" aria-hidden="true"></span>
      <span class="pr-2 pl-1 font-mono text-[11px] text-muted-foreground">{formatShortcut(hint)}</span>
    {/if}
  </div>
{/if}
