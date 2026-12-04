<script lang="ts">
  import { formatShortcut } from '#lib/platform.ts'
  import {
    bindingFor,
    comboFromEvent,
    conflictFor,
    EDITOR_SHORTCUTS,
    isCustomised,
    resetAllBindings,
    resetBinding,
    setBinding,
    SHORTCUTS,
    type ShortcutGroup
  } from '#lib/stores/shortcuts.svelte.ts'
  import Button from '@pencilt/ui/components/Button.svelte'
  import Kbd from '@pencilt/ui/components/Kbd.svelte'

  const groups: ShortcutGroup[] = ['General', 'Notes', 'View']
  let recording = $state<string | null>(null)
  let message = $state<string | null>(null)

  function record(id: string) {
    recording = id
    message = 'Press the new keys. Esc cancels.'
  }

  function onkeydown(event: KeyboardEvent) {
    if (!recording) return
    event.preventDefault()
    event.stopPropagation()
    if (event.key === 'Escape') {
      recording = null
      message = null
      return
    }
    const combo = comboFromEvent(event)
    if (!combo) {
      message = 'Use at least one of ⌘, Ctrl or a function key.'
      return
    }
    const conflict = conflictFor(recording, combo)
    if (conflict) {
      message = `${formatShortcut(combo)} is already used by ${conflict}.`
      return
    }
    setBinding(recording, combo)
    recording = null
    message = null
  }
</script>

<svelte:window onkeydowncapture={onkeydown} />

<div class="flex max-w-2xl flex-col gap-8">
  {#each groups as group (group)}
    <section aria-labelledby="group-{group}">
      <h2 id="group-{group}" class="m-0 mb-2 text-sm font-semibold">{group}</h2>
      <ul class="m-0 list-none divide-y divide-border border-y border-border p-0">
        {#each SHORTCUTS.filter((s) => s.group === group) as shortcut (shortcut.id)}
          <li class="flex min-h-12 items-center justify-between gap-4">
            <span class="text-sm">{shortcut.label}</span>
            <span class="flex items-center gap-2">
              {#if isCustomised(shortcut.id)}
                <Button variant="link" class="text-xs" onclick={() => resetBinding(shortcut.id)}>Reset</Button>
              {/if}
              <button
                type="button"
                class={[
                  'min-w-24 rounded-md border px-2 py-1 text-right font-mono text-xs transition-colors',
                  recording === shortcut.id
                    ? 'border-primary bg-accent text-primary'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                ]}
                aria-label="Change the shortcut for {shortcut.label}. Now {formatShortcut(bindingFor(shortcut.id)) ||
                  'none'}."
                onclick={() => record(shortcut.id)}>
                {recording === shortcut.id ? 'Press keys' : formatShortcut(bindingFor(shortcut.id)) || 'None'}
              </button>
            </span>
          </li>
        {/each}
      </ul>
    </section>
  {/each}

  {#if message}<p class="m-0 text-[13px] text-muted-foreground" role="status">{message}</p>{/if}

  <section aria-labelledby="group-editor">
    <h2 id="group-editor" class="m-0 mb-2 text-sm font-semibold">While writing</h2>
    <ul class="m-0 grid list-none grid-cols-1 gap-x-8 p-0 sm:grid-cols-2">
      {#each EDITOR_SHORTCUTS as shortcut (shortcut.label)}
        <li class="flex min-h-10 items-center justify-between gap-4 border-b border-border">
          <span class="text-sm">{shortcut.label}</span>
          <Kbd>{formatShortcut(shortcut.binding)}</Kbd>
        </li>
      {/each}
    </ul>
  </section>

  <div><Button variant="outline" onclick={resetAllBindings}>Reset all shortcuts</Button></div>
</div>
