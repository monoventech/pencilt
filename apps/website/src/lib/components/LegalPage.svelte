<script lang="ts">
  import type { Snippet } from 'svelte'

  let { title, updated, children }: { title: string; updated: string; children: Snippet } = $props()
</script>

<article class="site-container py-14 md:py-24">
  <div class="legal mx-auto max-w-[680px]">
    <h1 class="m-0 font-display text-[42px] leading-tight font-normal tracking-[-0.02em] md:text-[52px]">{title}</h1>
    <p class="mt-3 mb-12 text-sm text-muted-foreground">Last updated: {updated}</p>
    {@render children()}
  </div>
</article>

<style>
  .legal :global(section) {
    margin-bottom: 36px;
  }
  .legal :global(h2) {
    margin: 0 0 12px;
    font-size: 18px;
    font-weight: 600;
  }
  .legal :global(p) {
    margin: 0 0 14px;
    color: var(--muted-foreground);
    font-size: 16px;
    line-height: 1.7;
  }
  .legal :global(a) {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
