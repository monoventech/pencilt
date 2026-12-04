<script lang="ts">
  import { page } from '$app/state'
  import Button from '@pencilt/ui/components/Button.svelte'
</script>

<svelte:head><title>{page.status === 404 ? 'Page not found' : 'Something went wrong'} · Pencilt</title></svelte:head>

<div class="site-container py-24 md:py-36">
  <p class="m-0 mb-3 font-mono text-sm text-muted-foreground">{page.status}</p>
  <h1 class="m-0 font-display text-[42px] leading-tight font-normal tracking-[-0.02em] md:text-[60px]">
    {page.status === 404 ? 'This page isn’t here.' : 'Something went wrong.'}
  </h1>
  <p class="mt-4 mb-8 text-lg text-muted-foreground">
    {page.status === 404 ? 'The link may be old, or the page has moved.' : 'Try again in a moment.'}
  </p>
  <div class="flex flex-wrap gap-3">
    <Button href="/" size="lg">Go to the home page</Button>
    <Button href="/download/" variant="outline" size="lg">Download Pencilt</Button>
  </div>
</div>
