<script lang="ts">
  import { config } from '#lib/config.ts'
  import { linkTo, NEW_TAB_NOTE } from '#lib/links.ts'
  import MadeByMonoven from '@pencilt/ui/brand/MadeByMonoven.svelte'
  import PenciltLockup from '@pencilt/ui/brand/PenciltLockup.svelte'

  let { badgeSize = 72 }: { badgeSize?: number } = $props()

  const columns = $derived([
    {
      title: 'Product',
      links: [
        { href: config.appUrl, label: 'Web app' },
        { href: '/download/', label: 'Download' },
        { href: '/changelog/', label: 'Changelog' }
      ]
    },
    {
      title: 'Legal',
      links: [
        { href: '/legal/privacy/', label: 'Privacy' },
        { href: '/legal/terms/', label: 'Terms' }
      ]
    },
    {
      title: 'Connect',
      links: [
        ...(config.sourceIsPublic ? [{ href: config.githubUrl, label: 'GitHub' }] : []),
        { href: 'mailto:support@monoven.com', label: 'Support' },
        { href: 'mailto:hey@monoven.com', label: 'Email us' },
        { href: 'https://monoven.com', label: 'Monoven' }
      ]
    }
  ])
</script>

<footer class="border-t border-border bg-background">
  <div class="site-container grid gap-10 pt-14 pb-10 md:grid-cols-[1fr_auto]">
    <div class="flex flex-col items-start gap-6">
      <a href="/" class="rounded-md text-foreground no-underline" aria-label="Pencilt home">
        <PenciltLockup size={24} />
      </a>
      <MadeByMonoven size={badgeSize} class="max-md:!h-[72px] max-md:!w-[72px]" aria-describedby={NEW_TAB_NOTE} />
    </div>
    <div class="grid grid-cols-2 gap-x-16 gap-y-8 sm:grid-cols-3">
      {#each columns as column (column.title)}
        <div>
          <h2 class="m-0 mb-3 text-[13px] font-medium tracking-[0.02em] text-muted-foreground">{column.title}</h2>
          <ul class="m-0 flex list-none flex-col p-0">
            {#each column.links as link (link.href)}
              <li>
                <a
                  {...linkTo(link.href)}
                  class="inline-flex min-h-9 items-center text-[15px] text-foreground no-underline hover:underline hover:underline-offset-4">
                  {link.label}
                </a>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </div>
  <div class="site-container border-t border-border py-6">
    <p class="m-0 text-[13px] text-muted-foreground">© 2026 Monoven Ltd.</p>
  </div>
</footer>
