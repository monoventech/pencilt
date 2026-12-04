<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import AboutPanel from '#lib/components/settings/AboutPanel.svelte'
  import AppearanceForm from '#lib/components/settings/AppearanceForm.svelte'
  import FilesForm from '#lib/components/settings/FilesForm.svelte'
  import ShortcutsForm from '#lib/components/settings/ShortcutsForm.svelte'
  import WritingForm from '#lib/components/settings/WritingForm.svelte'
  import Toasts from '#lib/components/ui/Toasts.svelte'
  import { shell } from '#lib/platform.ts'
  import { ui } from '#lib/stores/ui.svelte.ts'
  import ChevronLeft from '@lucide/svelte/icons/chevron-left'
  import X from '@lucide/svelte/icons/x'
  import Tabs from '@pencilt/ui/components/Tabs.svelte'

  type TabId = 'appearance' | 'writing' | 'files' | 'shortcuts' | 'about'

  const allTabs: { id: TabId; label: string; controls: string }[] = [
    { id: 'appearance', label: 'Appearance', controls: 'settings-panel' },
    { id: 'writing', label: 'Writing', controls: 'settings-panel' },
    { id: 'files', label: 'Files', controls: 'settings-panel' },
    { id: 'shortcuts', label: 'Shortcuts', controls: 'settings-panel' },
    { id: 'about', label: 'About', controls: 'settings-panel' }
  ]

  const tabs = $derived(ui.phone || shell() === 'phone-app' ? allTabs.filter((t) => t.id !== 'shortcuts') : allTabs)
  const requested = $derived(page.url.searchParams.get('tab') as TabId | null)
  let active = $state<TabId>('appearance')

  $effect(() => {
    if (requested && tabs.some((t) => t.id === requested)) active = requested
  })

  const activeLabel = $derived(tabs.find((t) => t.id === active)?.label ?? 'Settings')

  function close() {
    if (history.length > 1) history.back()
    else void goto(resolve('/'))
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && !event.defaultPrevented && document.activeElement?.tagName !== 'SELECT') close()
  }
</script>

<svelte:window {onkeydown} />
<svelte:head><title>Settings · Pencilt</title></svelte:head>

<div class="flex h-dvh flex-col bg-background text-foreground">
  {#if ui.phone}
    <header class="shrink-0 px-5" style="padding-top: calc(var(--safe-top) + 8px)">
      <button type="button" class="-ml-2 flex h-11 items-center gap-1 rounded-md pr-2 text-[15px]" onclick={close}>
        <ChevronLeft size={20} />Library
      </button>
      <h1 class="mt-2 mb-3 text-[28px] leading-tight font-semibold tracking-[-0.01em]">{activeLabel}</h1>
      <div class="scroll-thin -mx-5 overflow-x-auto px-5">
        <Tabs {tabs} {active} label="Settings sections" onchange={(id) => (active = id)} />
      </div>
    </header>
  {:else}
    <header class="shrink-0 px-8 pt-7" style="padding-left: max(32px, var(--traffic-lights))" data-tauri-drag-region>
      <div class="mb-4 flex items-center justify-between" data-tauri-drag-region>
        <h1 class="m-0 text-xl leading-snug font-semibold tracking-[-0.01em]">Settings</h1>
        <button
          type="button"
          class="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label="Close settings"
          title="Close (esc)"
          onclick={close}>
          <X size={18} />
        </button>
      </div>
      <Tabs {tabs} {active} label="Settings sections" onchange={(id) => (active = id)} />
    </header>
  {/if}

  <main class={['scroll-thin min-h-0 flex-1 overflow-y-auto', ui.phone ? 'px-5 pt-5 pb-10' : 'px-8 pt-7 pb-10']}>
    <div id="settings-panel" role="tabpanel" aria-labelledby="tab-{active}">
      {#if active === 'appearance'}
        <AppearanceForm />
      {:else if active === 'writing'}
        <WritingForm />
      {:else if active === 'files'}
        <FilesForm />
      {:else if active === 'shortcuts'}
        <ShortcutsForm />
      {:else}
        <AboutPanel />
      {/if}
    </div>
  </main>

  <footer
    class="flex shrink-0 items-center justify-between gap-4 border-t border-border px-8 pt-3.5 pb-4.5 text-[13px] text-muted-foreground"
    style="padding-bottom: calc(18px + var(--safe-bottom))">
    {#if ui.phone}
      <span>Changes apply straight away.</span>
      <a
        href="https://monoven.com"
        target="_blank"
        rel="noopener"
        class="text-[13px] font-medium text-muted-foreground no-underline">
        Made by Monoven
      </a>
    {:else}
      <a
        href="https://monoven.com"
        target="_blank"
        rel="noopener"
        class="text-[13px] font-medium text-muted-foreground no-underline hover:text-foreground">
        Made by Monoven
      </a>
      <span>Changes apply straight away. Nothing to save.</span>
    {/if}
  </footer>
</div>

<Toasts />
