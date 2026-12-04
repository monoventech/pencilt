<script lang="ts">
  import PencilIllustration from '#lib/components/PencilIllustration.svelte'
  import ProductDemo from '#lib/components/ProductDemo.svelte'
  import { config } from '#lib/config.ts'
  import { linkTo } from '#lib/links.ts'
  import { detectPlatform, PLATFORM_NAMES, type Platform } from '#lib/platform.ts'
  import { fetchLatestRelease } from '#lib/releases.ts'
  import Check from '@lucide/svelte/icons/check'
  import Code from '@lucide/svelte/icons/code'
  import FileText from '@lucide/svelte/icons/file-text'
  import Folder from '@lucide/svelte/icons/folder'
  import Globe from '@lucide/svelte/icons/globe'
  import Laptop from '@lucide/svelte/icons/laptop'
  import Smartphone from '@lucide/svelte/icons/smartphone'
  import { PAPERS } from '@pencilt/themes'
  import Badge from '@pencilt/ui/components/Badge.svelte'
  import Button from '@pencilt/ui/components/Button.svelte'
  import { onMount } from 'svelte'

  let platform = $state<Platform>('macos')
  let version = $state<string | null>(null)

  onMount(() => {
    platform = detectPlatform()
    void fetchLatestRelease().then((latest) => {
      if (latest) version = latest.version
    })
  })

  const downloadName = $derived(platform === 'other' ? 'Mac' : PLATFORM_NAMES[platform])
  const others = $derived(
    (['macos', 'windows', 'linux'] as const)
      .filter((p) => p !== (platform === 'other' ? 'macos' : platform))
      .map((p) => PLATFORM_NAMES[p])
      .join(' and ')
  )

  const included = [
    'Write, Split and Read views',
    'All four papers, plus your own',
    '21 fonts',
    'PDF, HTML and EPUB export',
    'Books: a folder as one PDF or EPUB',
    'Version history',
    'Apps for Mac, Windows and Linux',
    'Unlimited notes'
  ]
</script>

<svelte:head>
  <title>Pencilt · Write in plain text. Read it like a book.</title>
  <meta
    name="description"
    content="Pencilt is a quiet markdown editor with a live preview that sets your words like a well-made page. Free on the web, Mac, Windows and Linux." />
  <meta property="og:title" content="Pencilt · Write in plain text. Read it like a book." />
  <meta
    property="og:description"
    content="A quiet markdown editor with a live preview that sets your words like a well-made page." />
  <link rel="canonical" href="https://pencilt.com/" />
</svelte:head>

<section aria-labelledby="hero-title" class="grain border-b border-border bg-paper text-paper-ink">
  <div class="site-container flex flex-wrap items-center gap-x-16 gap-y-10 py-14 md:py-28">
    <div class="min-w-0 flex-[1_1_520px]">
      <p class="m-0 mb-4 text-[13px] tracking-[0.02em] text-muted-foreground md:text-sm">
        Markdown editor for the web, Mac, Windows and Linux
      </p>
      <h1
        id="hero-title"
        class="m-0 font-display text-[42px] leading-[1.04] font-normal tracking-[-0.03em] text-balance md:text-[76px] md:leading-[1.02]">
        Write in plain text. Read it like a <i>book</i>.
      </h1>
      <p class="mt-6 mb-8 max-w-[38rem] text-[17px] leading-relaxed text-muted-foreground md:text-lg">
        Pencilt is a quiet markdown editor with a live preview that sets your words like a well-made page. Your notes
        stay plain markdown that you own.
      </p>
      <div class="flex flex-wrap gap-3">
        <Button {...linkTo(config.appUrl)} size="lg">Open the web app</Button>
        <Button href="/download/" variant="outline" size="lg">Download for {downloadName}</Button>
      </div>
      <p class="mt-[18px] mb-0 text-sm leading-normal text-muted-foreground">
        Free{config.sourceIsPublic ? ' and open source' : ''}. Also on {others}. No account needed.
      </p>
    </div>
    <div class="min-w-0 flex-[0_1_400px] text-paper-ink max-md:hidden">
      <PencilIllustration />
    </div>
  </div>
</section>

<section id="features" aria-labelledby="demo-title" class="py-[clamp(64px,9vw,128px)]">
  <div class="site-container">
    <h2
      id="demo-title"
      class="m-0 font-display text-[34px] leading-tight font-normal tracking-[-0.02em] md:text-[46px]">
      One note, start to finish
    </h2>
    <p class="mt-4 mb-10 max-w-[38rem] text-[17px] leading-relaxed text-muted-foreground">
      Here is a real note in Pencilt. The markdown on the left, the page on the right, updating as you type.
    </p>
    <ProductDemo />
    <ol class="m-0 mt-10 grid list-none gap-8 p-0 md:grid-cols-3">
      {#each [{ title: 'Write in markdown', body: 'The marks stay visible but quiet, in a mono face built for typing.' }, { title: 'Watch it set as you type', body: 'Every keystroke renders straight away. Switch between write, split and read whenever you like.' }, { title: 'Read it, or export it', body: 'Read the finished page, or export it to PDF or HTML when it is ready to share.' }] as step, index (step.title)}
        <li>
          <p class="m-0 mb-2 font-mono text-sm text-primary">0{index + 1}</p>
          <h3 class="m-0 mb-2 text-lg font-semibold">{step.title}</h3>
          <p class="m-0 text-[15px] leading-relaxed text-muted-foreground">{step.body}</p>
        </li>
      {/each}
    </ol>
  </div>
</section>

<section aria-labelledby="look-title" class="border-t border-border py-[clamp(64px,9vw,128px)]">
  <div class="site-container">
    <h2
      id="look-title"
      class="m-0 font-display text-[34px] leading-tight font-normal tracking-[-0.02em] md:text-[46px]">
      Make it look the way you like
    </h2>
    <p class="mt-4 mb-10 text-[17px] leading-relaxed text-muted-foreground">
      Every paper and every font comes with the free app.
    </p>

    <div class="grid gap-6 md:grid-cols-2">
      <article class="rounded-2xl border border-border bg-card p-7">
        <h3 class="m-0 mb-2 text-lg font-semibold">Four papers, one click apart</h3>
        <p class="m-0 mb-6 text-[15px] leading-relaxed text-muted-foreground">
          Editorial, Technical, Minimal and Manuscript. Each sets how a note reads and exports, in light or dark.
        </p>
        <ul class="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-4">
          {#each PAPERS as paper (paper.id)}
            <li class="flex flex-col items-center gap-2">
              <span
                class="flex h-[76px] w-full flex-col justify-between rounded-md border border-border p-2.5"
                style="background: {paper.light.canvas}; color: {paper.light.ink}; font-family: {paper.sample === 'mono'
                  ? 'var(--font-mono)'
                  : paper.sample === 'sans'
                    ? 'var(--font-sans)'
                    : 'var(--font-display)'}"
                aria-hidden="true">
                <span
                  class="text-lg leading-none"
                  style="font-weight: {paper.titleWeight === 650 ? 600 : paper.titleWeight}">
                  Aa
                </span>
                <span class="block h-[3px] w-3/5 rounded-full" style="background: {paper.light.mark}; opacity: 0.6"
                ></span>
              </span>
              <span class="text-[13px]">{paper.name}</span>
            </li>
          {/each}
        </ul>
      </article>

      <article class="rounded-2xl border border-border bg-card p-7">
        <h3 class="m-0 mb-2 text-lg font-semibold">15+ fonts, one for writing and one for reading</h3>
        <p class="m-0 mb-6 text-[15px] leading-relaxed text-muted-foreground">
          Pick each separately, then set the text size and line length.
        </p>
        <div class="grid grid-cols-2 gap-2.5" aria-hidden="true">
          <div class="rounded-md bg-muted p-3.5">
            <p class="m-0 mb-2 text-xs text-muted-foreground">Writing</p>
            <p class="m-0 font-mono text-sm"><span class="text-muted-foreground">##</span> Draft two</p>
          </div>
          <div class="rounded-md border border-border bg-paper p-3.5">
            <p class="m-0 mb-1 text-xs text-muted-foreground">Reading</p>
            <p class="m-0 font-display text-[22px] leading-tight">Draft two</p>
          </div>
        </div>
        <div class="mt-5 grid grid-cols-2 gap-x-5 gap-y-4" aria-hidden="true">
          {#each [{ label: 'Text size', value: 45 }, { label: 'Line length', value: 50 }] as slider (slider.label)}
            <div>
              <p class="m-0 mb-2 text-[13px] text-muted-foreground">{slider.label}</p>
              <span class="relative block h-1.5 rounded-full bg-border">
                <span class="absolute inset-y-0 left-0 rounded-full bg-primary" style="width: {slider.value}%"></span>
                <span
                  class="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-primary shadow-sm"
                  style="left: {slider.value}%"></span>
              </span>
            </div>
          {/each}
        </div>
      </article>

      <article class="rounded-2xl border border-border bg-card p-7">
        <h3 class="m-0 mb-2 text-lg font-semibold">Plain .md files you own</h3>
        <p class="m-0 mb-6 text-[15px] leading-relaxed text-muted-foreground">
          Local-first, with no account. Open the same files in any editor, today or in ten years.
        </p>
        <div
          class="rounded-md bg-muted px-4 py-3.5 font-mono text-[13px] leading-[1.9]"
          aria-label="A Pencilt folder with three notes">
          <p class="m-0 flex items-center gap-2"><Folder size={15} class="text-muted-foreground" />Notes/field-notes</p>
          <p class="m-0 pl-6">tide-tables.md</p>
          <p class="m-0 pl-6">on-writing-slowly.md</p>
          <p class="m-0 pl-6 text-muted-foreground">reading-log-october.md</p>
        </div>
      </article>

      <article class="rounded-2xl border border-border bg-card p-7">
        <h3 class="m-0 mb-2 text-lg font-semibold">PDF and HTML when it is ready</h3>
        <p class="m-0 mb-6 text-[15px] leading-relaxed text-muted-foreground">
          Export a note to PDF or HTML in one step, set on the paper you read it on.
        </p>
        <div class="flex flex-wrap gap-2.5" aria-label="Exported files">
          <span
            class="inline-flex h-12 items-center gap-2.5 rounded-md border border-border bg-background px-4 text-sm">
            <FileText size={16} class="text-muted-foreground" />tide-tables.pdf
          </span>
          <span
            class="inline-flex h-12 items-center gap-2.5 rounded-md border border-border bg-background px-4 text-sm">
            <Code size={16} class="text-muted-foreground" />tide-tables.html
          </span>
        </div>
      </article>
    </div>
  </div>
</section>

<section aria-labelledby="read-title" class="dark bg-background py-[clamp(64px,9vw,120px)] text-foreground">
  <div class="site-container grid items-center gap-12 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
    <div>
      <h2
        id="read-title"
        class="m-0 font-display text-[34px] leading-tight font-normal tracking-[-0.02em] md:text-[46px]">
        Then read it like a book
      </h2>
      <p class="mt-4 mb-0 text-[17px] leading-relaxed text-muted-foreground">
        Read view hides the marks and sets your note in a proper reading face, at a measure that is easy on the eyes.
        Shown here in dark.
      </p>
    </div>
    <div
      class="rounded-2xl border border-border bg-card px-6 py-9 md:px-12"
      role="img"
      aria-label="A note in read view, in dark">
      <p class="m-0 font-display text-[32px] leading-tight font-medium tracking-[-0.02em]">On writing slowly</p>
      <p class="mt-2 mb-6 text-[13px] text-muted-foreground">Field notes · 2 min read</p>
      <p class="m-0 mb-4 font-display text-lg leading-[1.7] text-paper-ink">
        Most of what I write starts as a mess in a plain file. That is the point. A <b class="font-semibold">
          plain file
        </b> asks nothing of you: no blocks, no databases, just words and a few marks.
      </p>
      <p class="relative m-0 font-display text-xl text-paper-ink italic">
        <span class="absolute -left-6 text-paper-mark not-italic">“</span>The page is patient. It will wait while you
        think.
      </p>
    </div>
  </div>
</section>

<section aria-labelledby="where-title" class="py-[clamp(64px,9vw,128px)]">
  <div class="site-container">
    <h2
      id="where-title"
      class="m-0 mb-10 font-display text-[34px] leading-tight font-normal tracking-[-0.02em] md:text-[46px]">
      Write wherever you are
    </h2>
    <div class="grid gap-6 md:grid-cols-3">
      <article class="flex flex-col rounded-2xl border border-border bg-card p-7">
        <Globe size={24} class="mb-5" />
        <h3 class="m-0 mb-2 text-lg font-semibold">Web</h3>
        <p class="m-0 mb-6 flex-1 text-[15px] leading-relaxed text-muted-foreground">
          Runs in your browser at app.pencilt.com. Nothing to install.
        </p>
        <a {...linkTo(config.appUrl)} class="link-underline self-start text-[15px]">Open the web app</a>
      </article>
      <article class="flex flex-col rounded-2xl border border-border bg-card p-7">
        <Laptop size={24} class="mb-5" />
        <h3 class="m-0 mb-2 text-lg font-semibold">Desktop</h3>
        <p class="m-0 mb-6 flex-1 text-[15px] leading-relaxed text-muted-foreground">
          For macOS, Windows and Linux.{version ? ` Version ${version}.` : ''}
        </p>
        <a href="/download/" class="link-underline self-start text-[15px]">Download</a>
      </article>
      <article class="flex flex-col rounded-2xl border border-border bg-muted p-7">
        <Smartphone size={24} class="mb-5 text-muted-foreground" />
        <h3 class="m-0 mb-2 text-lg font-semibold">Phone</h3>
        <p class="m-0 mb-6 flex-1 text-[15px] leading-relaxed text-muted-foreground">For iOS and Android.</p>
        <Badge variant="outline">Coming soon</Badge>
      </article>
    </div>
  </div>
</section>

<section
  id="open-source"
  aria-labelledby="open-source-title"
  class="border-t border-border bg-muted/50 py-[clamp(64px,9vw,128px)]">
  <div class="site-container">
    <h2
      id="open-source-title"
      class="m-0 font-display text-[34px] leading-tight font-normal tracking-[-0.02em] md:text-[46px]">
      Free and open source
    </h2>
    <p class="mt-4 mb-10 max-w-[40rem] text-[17px] leading-relaxed text-muted-foreground">
      Every feature is free, for everyone. The code is on GitHub under the MIT License, so you can read it or build your
      own copy.
    </p>
    <div
      class="flex max-w-[880px] flex-col gap-8 rounded-2xl border border-border bg-card p-8 md:flex-row md:items-end md:justify-between">
      <ul class="m-0 grid list-none gap-2.5 p-0 sm:grid-cols-2 sm:gap-x-10">
        {#each included as feature (feature)}
          <li class="flex items-center gap-2.5 text-[15px]">
            <Check size={16} class="shrink-0 text-muted-foreground" />{feature}
          </li>
        {/each}
      </ul>
      <div class="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
        <Button {...linkTo(config.appUrl)} size="lg">Start writing</Button>
        <Button {...linkTo(config.githubUrl)} size="lg" variant="outline">View the code</Button>
      </div>
    </div>
  </div>
</section>

<section aria-labelledby="cta-title" class="border-t border-border py-[clamp(72px,10vw,140px)]">
  <div class="site-container">
    <h2 id="cta-title" class="m-0 font-display text-[44px] leading-none font-normal tracking-[-0.03em] md:text-[76px]">
      Start writing.
    </h2>
    <p class="mt-6 mb-8 text-lg text-muted-foreground">Free, local-first, and no account needed.</p>
    <div class="flex flex-wrap gap-3">
      <Button {...linkTo(config.appUrl)} size="lg">Open the web app</Button>
      <Button href="/download/" variant="outline" size="lg">Download</Button>
    </div>
  </div>
</section>
