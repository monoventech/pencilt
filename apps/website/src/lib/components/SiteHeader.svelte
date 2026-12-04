<script lang="ts">
  import { page } from '$app/state'
  import ThemeToggle from '#lib/components/ThemeToggle.svelte'
  import { config, navLinks } from '#lib/config.ts'
  import { linkTo } from '#lib/links.ts'
  import Menu from '@lucide/svelte/icons/menu'
  import X from '@lucide/svelte/icons/x'
  import PenciltLockup from '@pencilt/ui/brand/PenciltLockup.svelte'
  import Button from '@pencilt/ui/components/Button.svelte'

  let open = $state(false)
  const links = $derived([...navLinks, ...(config.sourceIsPublic ? [{ href: config.githubUrl, label: 'GitHub' }] : [])])

  function current(href: string): boolean {
    return !href.startsWith('/#') && href.startsWith('/') && page.url.pathname.startsWith(href)
  }

  $effect(() => {
    void page.url.pathname
    open = false
  })
</script>

<header class="sticky top-0 z-40 border-b border-border bg-background">
  <div class="site-container flex h-16 items-center justify-between gap-4">
    <a
      href="/"
      class="-ml-1 inline-flex items-center rounded-md px-1 py-2 text-foreground no-underline"
      aria-label="Pencilt home">
      <PenciltLockup size={24} />
    </a>

    <nav aria-label="Main" class="hidden md:block">
      <ul class="m-0 flex list-none gap-1 p-0">
        {#each links as link (link.href)}
          <li>
            <a
              {...linkTo(link.href)}
              class={[
                'inline-flex h-10 items-center rounded-md px-3 text-[15px] no-underline transition-colors',
                current(link.href) ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'
              ]}
              aria-current={current(link.href) ? 'page' : undefined}>
              {link.label}
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    <div class="flex items-center gap-2">
      <div class="hidden md:block"><ThemeToggle /></div>
      <span class="hidden sm:inline-flex">
        <Button {...linkTo(config.appUrl)} variant="outline">Open the web app</Button>
      </span>
      <span class="inline-flex sm:hidden">
        <Button {...linkTo(config.appUrl)} variant="outline" size="lg">Open app</Button>
      </span>
      <button
        type="button"
        class="grid size-11 place-items-center rounded-md text-foreground md:hidden"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls="site-menu"
        onclick={() => (open = !open)}>
        {#if open}<X size={20} />{:else}<Menu size={20} />{/if}
      </button>
    </div>
  </div>

  {#if open}
    <nav id="site-menu" aria-label="Main" class="border-t border-border bg-background md:hidden">
      <ul class="site-container m-0 flex list-none flex-col py-2">
        {#each links as link (link.href)}
          <li>
            <a
              {...linkTo(link.href)}
              class="flex h-12 items-center text-base text-foreground no-underline"
              aria-current={current(link.href) ? 'page' : undefined}
              onclick={() => (open = false)}>
              {link.label}
            </a>
          </li>
        {/each}
        <li class="flex h-14 items-center justify-between border-t border-border">
          <span class="text-base">Theme</span>
          <ThemeToggle />
        </li>
      </ul>
    </nav>
  {/if}
</header>
