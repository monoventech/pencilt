<script lang="ts">
  import Bold from '@lucide/svelte/icons/bold'
  import ChevronDown from '@lucide/svelte/icons/chevron-down'
  import Hash from '@lucide/svelte/icons/hash'
  import Italic from '@lucide/svelte/icons/italic'
  import Link from '@lucide/svelte/icons/link'
  import List from '@lucide/svelte/icons/list'
  import SquareCheck from '@lucide/svelte/icons/square-check'
  import type { EditorView } from '@codemirror/view'
  import { isInlineActive, lineFormatAt, runFormat, type FormatCommand } from '@pencilt/editor'

  interface Props {
    view: EditorView
    version: number
    ondone: () => void
  }

  let { view, version, ondone }: Props = $props()

  const keys: { command: FormatCommand; label: string; icon: typeof Bold }[] = [
    { command: 'heading', label: 'Heading', icon: Hash },
    { command: 'bold', label: 'Bold', icon: Bold },
    { command: 'italic', label: 'Italic', icon: Italic },
    { command: 'bulletList', label: 'List', icon: List },
    { command: 'taskList', label: 'Task', icon: SquareCheck },
    { command: 'link', label: 'Link', icon: Link }
  ]

  let bump = $state(0)

  function isActive(command: FormatCommand): boolean {
    void version
    void bump
    const line = lineFormatAt(view.state)
    if (command === 'heading' || command === 'bulletList' || command === 'taskList') return line === command
    return isInlineActive(view.state, command)
  }

  function press(command: FormatCommand) {
    runFormat(view, command)
    bump++
  }
</script>

<div
  role="toolbar"
  aria-label="Markdown keys"
  class="fixed inset-x-0 z-30 flex items-center gap-1 border-t border-border bg-background px-2"
  style="bottom: var(--keyboard-height); padding-bottom: max(4px, calc(var(--safe-bottom) - var(--keyboard-height)))">
  {#each keys as key (key.command)}
    {@const Icon = key.icon}
    {@const active = isActive(key.command)}
    <button
      type="button"
      class={['my-1 grid size-11 place-items-center rounded-md', active ? 'bg-accent text-primary' : 'text-foreground']}
      aria-label={key.label}
      aria-pressed={active}
      onmousedown={(event) => event.preventDefault()}
      onclick={() => press(key.command)}>
      <Icon size={20} />
    </button>
  {/each}
  <button
    type="button"
    class="my-1 ml-auto grid size-11 place-items-center rounded-md text-muted-foreground"
    aria-label="Hide keyboard"
    onmousedown={(event) => event.preventDefault()}
    onclick={ondone}>
    <ChevronDown size={20} />
  </button>
</div>
