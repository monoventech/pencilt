<script lang="ts">
  import { pickImportFiles } from '#lib/commands.ts'
  import { deviceName, formatShortcut, shell } from '#lib/platform.ts'
  import { chooseFolder, startWriting } from '#lib/stores/library.svelte.ts'
  import { bindingFor } from '#lib/stores/shortcuts.svelte.ts'
  import { toast } from '#lib/stores/toast.svelte.ts'
  import { setPhoneScreen, ui } from '#lib/stores/ui.svelte.ts'
  import ArrowDown from '@lucide/svelte/icons/arrow-down'
  import BookOpen from '@lucide/svelte/icons/book-open'
  import FileText from '@lucide/svelte/icons/file-text'
  import HardDrive from '@lucide/svelte/icons/hard-drive'
  import PenciltLockup from '@pencilt/ui/brand/PenciltLockup.svelte'
  import Button from '@pencilt/ui/components/Button.svelte'

  const kind = shell()
  let busy = $state(false)

  const intro = $derived(
    kind === 'desktop'
      ? 'Pencilt keeps every note as a markdown file in a folder you choose. Nothing to import, nothing to lock in, nothing to lose.'
      : kind === 'phone-app'
        ? `Every note is a markdown file on this ${deviceName()}. Nothing to sign up for, nothing to lock in.`
        : 'Pencilt keeps your notes in this browser as plain markdown. No account, and you can download every note as an .md file.'
  )

  const features = $derived(
    kind === 'web'
      ? [
          {
            icon: HardDrive,
            title: 'Notes stay in this browser.',
            body: 'There is no account and no copy on a server.'
          },
          {
            icon: FileText,
            title: 'Plain .md, readable anywhere.',
            body: 'Download all your notes as .md files in one go.'
          },
          {
            icon: BookOpen,
            title: 'Four papers to read and export on.',
            body: 'Editorial, Technical, Minimal and Manuscript.'
          }
        ]
      : [
          { icon: HardDrive, title: 'Files stay on this device.', body: 'Pencilt never uploads your notes.' },
          {
            icon: FileText,
            title: 'Plain .md, readable anywhere.',
            body: 'Open the same files in any editor, today or in ten years.'
          },
          {
            icon: BookOpen,
            title: 'Four papers to read and export on.',
            body: 'Editorial, Technical, Minimal and Manuscript.'
          }
        ]
  )

  async function begin() {
    busy = true
    try {
      await startWriting()
      if (ui.phone) setPhoneScreen('note')
    } catch (err) {
      console.error('[first-run]', err)
      toast("Couldn't set up your notes folder. Try choosing one instead.", 'error')
    } finally {
      busy = false
    }
  }

  async function choose() {
    busy = true
    try {
      await chooseFolder()
    } catch (err) {
      console.error('[first-run]', err)
      toast("Couldn't open that folder. Pick another one.", 'error')
    } finally {
      busy = false
    }
  }
</script>

{#snippet demo()}
  <div class="overflow-hidden rounded-2xl border border-border bg-card shadow-md">
    <div class="bg-muted px-6 pt-5 pb-7 sm:px-7">
      <p class="m-0 mb-3 text-xs text-muted-foreground">You write</p>
      <div class="font-mono text-[13px] leading-[1.9] text-paper-ink sm:text-sm">
        <p class="m-0"><span class="text-paper-mark">#&nbsp;</span><b>Tide tables</b></p>
        <p class="m-0">
          The harbour keeps <span class="text-paper-mark">*</span><i>its own</i><span class="text-paper-mark">*</span> time.
        </p>
        <p class="m-0 hidden sm:block"><span class="text-paper-mark">&gt;&nbsp;</span>Two highs a day, give or take.</p>
      </div>
    </div>
    <div class="relative px-6 pt-7 pb-6 sm:px-7">
      <span
        class="absolute -top-4 left-6 grid size-8 place-items-center rounded-full border border-border bg-card text-primary sm:left-7"
        aria-hidden="true">
        <ArrowDown size={15} />
      </span>
      <p class="m-0 mb-2 text-xs text-muted-foreground">You read</p>
      <p class="m-0 font-display text-[28px] leading-tight font-medium tracking-tight sm:text-[32px]">Tide tables</p>
      <p class="mt-2 mb-0 font-display text-lg sm:text-xl">The harbour keeps <i>its own</i> time.</p>
      <p class="mt-3 mb-0 hidden font-display text-lg text-muted-foreground italic sm:block sm:text-xl">
        Two highs a day, give or take.
      </p>
    </div>
  </div>
{/snippet}

{#if ui.phone}
  <div
    class="grain flex h-dvh flex-col bg-paper px-[22px]"
    style="padding-top: calc(var(--safe-top) + 20px); padding-bottom: calc(var(--safe-bottom) + 16px)">
    <header class="flex h-11 items-center">
      <PenciltLockup size={22} />
    </header>
    <div class="min-h-0 flex-1 overflow-y-auto pt-6">
      <h1 class="m-0 font-display text-[34px] leading-[1.08] font-medium tracking-[-0.02em] text-balance">
        Write in plain text. Read it like a <i>book</i>.
      </h1>
      <p class="mt-4 mb-7 text-[15px] leading-relaxed text-muted-foreground">{intro}</p>
      {@render demo()}
    </div>
    <div class="shrink-0 pt-5">
      <div class="flex gap-2.5">
        <Button size="lg" class="flex-1" onclick={() => void begin()} disabled={busy}>Start writing</Button>
        <Button size="lg" variant="outline" class="flex-1" onclick={pickImportFiles}>Import notes</Button>
      </div>
      <p class="mt-3 mb-0 text-xs text-muted-foreground">
        {kind === 'web'
          ? 'Notes stay in this browser. Nothing is uploaded.'
          : `Files stay on this ${deviceName()}. Pencilt never uploads them.`}
      </p>
      <div class="mt-4 flex justify-center border-t border-border pt-3">
        <a
          href="https://monoven.com"
          target="_blank"
          rel="noopener"
          class="text-xs font-medium text-muted-foreground no-underline">
          Made by Monoven
        </a>
      </div>
    </div>
  </div>
{:else}
  <div class="grain flex h-dvh flex-col overflow-y-auto bg-paper">
    <header
      class="flex h-[72px] shrink-0 items-center justify-between pr-6 pl-[max(24px,var(--traffic-lights))] md:pr-[100px] md:pl-[max(86px,var(--traffic-lights))]"
      data-tauri-drag-region>
      <PenciltLockup size={26} />
      {#if kind === 'desktop'}
        <Button variant="ghost" size="sm" onclick={pickImportFiles}>Import notes</Button>
      {/if}
    </header>

    <main class="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-6 py-12 md:px-[120px]">
      <div class="grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,540px)]">
        <div>
          <h1 class="m-0 font-display text-[clamp(44px,4.5vw,66px)] leading-[1.04] font-medium tracking-[-0.025em]">
            Write in plain text.<br />Read it like a <i>book</i>.
          </h1>
          <p class="mt-6 mb-8 max-w-[34rem] text-lg leading-relaxed text-muted-foreground">{intro}</p>
          <div class="flex flex-wrap gap-3">
            <Button size="lg" onclick={() => void begin()} disabled={busy}>Start writing</Button>
            {#if kind === 'desktop'}
              <Button size="lg" variant="outline" onclick={() => void choose()} disabled={busy}>Choose a folder</Button>
            {:else}
              <Button size="lg" variant="outline" onclick={pickImportFiles}>Import notes</Button>
            {/if}
          </div>
          <p class="mt-4 mb-0 text-sm text-muted-foreground">Or drop .md files anywhere in this window.</p>
        </div>
        {@render demo()}
      </div>
    </main>

    <footer class="mx-auto w-full max-w-[1440px] shrink-0 px-6 pb-6 md:px-[120px]">
      <ul class="m-0 grid list-none gap-6 border-t border-border p-0 pt-8 md:grid-cols-3">
        {#each features as feature (feature.title)}
          {@const Icon = feature.icon}
          <li class="flex gap-3">
            <Icon size={20} class="mt-0.5 text-muted-foreground" />
            <p class="m-0 text-sm leading-snug">
              <span class="font-medium">{feature.title}</span><br />
              <span class="text-muted-foreground">{feature.body}</span>
            </p>
          </li>
        {/each}
      </ul>
      <div class="mt-8 flex items-center justify-between text-xs text-muted-foreground">
        <a
          href="https://monoven.com"
          target="_blank"
          rel="noopener"
          class="font-medium text-muted-foreground no-underline hover:text-foreground">
          Made by Monoven
        </a>
        <span>Press {formatShortcut(bindingFor('newNote'))} to start a note</span>
      </div>
    </footer>
  </div>
{/if}
