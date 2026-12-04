<script lang="ts">
  import { page } from '$app/state'
  import SiteFooter from '#lib/components/SiteFooter.svelte'
  import SiteHeader from '#lib/components/SiteHeader.svelte'
  import { NEW_TAB_NOTE } from '#lib/links.ts'
  import type { Snippet } from 'svelte'
  import '../app.css'

  let { children }: { children: Snippet } = $props()
</script>

<a href="#content" class="sr-only-focusable fixed top-2 left-2 z-50 rounded-md bg-background px-3 py-2 text-sm">
  Skip to content
</a>
<SiteHeader />
<main id="content">
  {@render children()}
</main>
<SiteFooter badgeSize={page.url.pathname === '/' ? 88 : 72} />
<span id={NEW_TAB_NOTE} hidden>Opens in a new tab</span>
