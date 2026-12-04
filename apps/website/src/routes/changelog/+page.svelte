<script lang="ts">
  import { formatReleaseDate } from '#lib/changelog.ts'

  let { data } = $props()
</script>

<svelte:head>
  <title>Changelog · Pencilt</title>
  <meta name="description" content="Every Pencilt release, newest first." />
  <link rel="canonical" href="https://pencilt.com/changelog/" />
</svelte:head>

<div class="site-container py-14 md:py-24">
  <div class="mx-auto max-w-[1040px]">
    <h1 class="m-0 font-display text-[42px] leading-tight font-normal tracking-[-0.02em] md:text-[60px]">Changelog</h1>
    <p class="mt-4 mb-12 text-lg text-muted-foreground">Every Pencilt release, newest first.</p>

    <ol class="m-0 max-w-[760px] list-none border-t border-border p-0">
      {#each data.entries as entry (entry.version)}
        <li
          class="grid gap-3 border-b border-border py-9 md:grid-cols-[200px_minmax(0,1fr)] md:gap-0"
          id="v{entry.version}">
          <div>
            <p class="m-0 font-mono text-[15px]">{entry.version}</p>
            <p class="mt-1 mb-0 text-sm text-muted-foreground">
              <time datetime={entry.date}>{formatReleaseDate(entry.date)}</time>
            </p>
          </div>
          <div>
            <h2 class="m-0 font-display text-[28px] leading-tight font-normal">{entry.title}</h2>
            {#if entry.summary}
              <p class="mt-3 mb-0 text-base leading-relaxed text-muted-foreground">{entry.summary}</p>
            {/if}
            {#if entry.points.length}
              <ul
                class="mt-4 mb-0 flex flex-col gap-2.5 pl-5 text-[15px] leading-relaxed text-muted-foreground marker:text-paper-mark">
                {#each entry.points as point, index (index)}
                  <li>{point}</li>
                {/each}
              </ul>
            {/if}
          </div>
        </li>
      {/each}
    </ol>
  </div>
</div>
