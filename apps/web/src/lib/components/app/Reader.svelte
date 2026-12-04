<script lang="ts">
  import { folderName, updateContent } from '#lib/stores/library.svelte.ts'
  import { currentPaper, paperStyle } from '#lib/paper.ts'
  import { getPrefs } from '#lib/stores/prefs.svelte.ts'
  import {
    escapeHTML,
    getOutline,
    getReadingStats,
    getTitle,
    onHighlightReady,
    parseMarkdown,
    renderPreview
  } from '@pencilt/editor'
  import type { Document } from '@pencilt/storage'
  import { onDestroy } from 'svelte'

  interface Props {
    note: Document
    variant?: 'full' | 'split' | 'phone'
    scrollRatio?: number | null
    onprogress?: (progress: { ratio: number; section: string | null; minutesLeft: number }) => void
    scroller?: HTMLElement | null
    label?: string
  }

  let { note, variant = 'full', scrollRatio = null, onprogress, scroller = $bindable(null), label }: Props = $props()

  const prefs = $derived(getPrefs())
  const paper = $derived(currentPaper())
  const textSize = $derived(
    variant === 'split' ? prefs.textSize - 1 : variant === 'phone' ? Math.min(prefs.textSize, 19) : prefs.textSize
  )
  const vars = $derived(paperStyle(textSize))
  const stats = $derived(getReadingStats(note.content))
  const outline = $derived(variant === 'full' ? getOutline(note.content).filter((item) => item.level <= 3) : [])
  const folder = $derived(folderName(note.folderId))

  let article: HTMLElement | undefined = $state()
  let activeSection = $state<string | null>(null)
  let highlightVersion = $state(0)

  const meta = $derived(
    [
      folder,
      `${stats.words.toLocaleString('en-GB')} ${stats.words === 1 ? 'word' : 'words'}`,
      `${Math.max(1, stats.minutes)} min read`
    ]
      .filter(Boolean)
      .join(' · ')
  )

  const html = $derived.by(() => {
    void highlightVersion
    const body = parseMarkdown(note.content)
    const metaHtml = variant === 'split' ? '' : `<p class="paper-meta">${escapeHTML(meta)}</p>`
    if (getTitle(note.content)) {
      const end = body.indexOf('</h1>')
      return end === -1 ? body : `${body.slice(0, end + 5)}${metaHtml}${body.slice(end + 5)}`
    }
    if (variant === 'split') return body
    return `<h1>${escapeHTML(note.title)}</h1>${metaHtml}${body}`
  })

  $effect(() => {
    if (!article) return
    renderPreview(html, article)
    article.querySelectorAll<HTMLInputElement>('input.task-list-item-checkbox').forEach((box, index) => {
      box.disabled = false
      box.setAttribute('aria-label', box.checked ? 'Done. Mark as not done' : 'Mark as done')
      box.dataset.taskIndex = String(index)
    })
  })

  function toggleTask(index: number) {
    let seen = -1
    const next = note.content.replace(/^(\s*(?:>\s*)*[-*+]\s+\[)([ xX])(\]\s)/gm, (match, open, mark, close) => {
      seen++
      if (seen !== index) return match
      return `${open}${mark === ' ' ? 'x' : ' '}${close}`
    })
    if (next !== note.content) updateContent(note.id, next)
  }

  function onclick(event: MouseEvent) {
    const target = event.target as HTMLElement
    if (target instanceof HTMLInputElement && target.classList.contains('task-list-item-checkbox')) {
      event.preventDefault()
      toggleTask(Number(target.dataset.taskIndex))
    }
  }

  const unsubscribe = onHighlightReady(() => highlightVersion++)
  onDestroy(unsubscribe)

  function sectionAt(container: HTMLElement): string | null {
    const headings = article?.querySelectorAll<HTMLElement>('h1[id], h2[id], h3[id]') ?? []
    const top = container.getBoundingClientRect().top + 96
    let current: string | null = null
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= top) current = heading.id
      else break
    }
    return current ?? headings[0]?.id ?? null
  }

  function onscroll() {
    if (!scroller) return
    const range = scroller.scrollHeight - scroller.clientHeight
    const ratio = range > 0 ? scroller.scrollTop / range : 1
    activeSection = sectionAt(scroller)
    const heading = activeSection ? article?.querySelector(`[id="${CSS.escape(activeSection)}"]`)?.textContent : null
    onprogress?.({ ratio, section: heading ?? null, minutesLeft: Math.ceil(stats.minutes * (1 - ratio)) })
  }

  $effect(() => {
    void html
    queueMicrotask(onscroll)
  })

  $effect(() => {
    if (scrollRatio === null || !scroller) return
    const range = scroller.scrollHeight - scroller.clientHeight
    scroller.scrollTop = scrollRatio * range
  })

  function jump(event: MouseEvent, id: string) {
    event.preventDefault()
    article?.querySelector(`[id="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
</script>

<div
  bind:this={scroller}
  class={['scroll-thin h-full min-h-0 overflow-y-auto', variant === 'full' && 'grain']}
  style="background: var(--pp-canvas); {vars}"
  {onscroll}
  data-testid="reader">
  {#if label}
    <p class="m-0 px-[clamp(24px,4vw,64px)] pt-6 font-sans text-xs font-medium tracking-[0.02em] text-muted-foreground">
      {label}
    </p>
  {/if}
  <div
    class={[
      'flex justify-center gap-12',
      variant === 'full' && 'px-[clamp(24px,6vw,80px)] pt-20 pb-24',
      variant === 'split' && 'px-[clamp(24px,4vw,64px)] pt-10 pb-16',
      variant === 'phone' && 'px-2 pt-8 pb-16'
    ]}>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
    <article
      bind:this={article}
      class={['pencilt-paper min-w-0 flex-[0_1_auto]', variant === 'phone' ? 'pl-[1.5em]' : 'pl-[1.6em]']}
      style="width: var(--pp-measure)"
      data-quote={paper.quote}
      aria-label={note.title}
      {onclick}>
    </article>

    {#if outline.length > 1}
      <nav aria-label="On this page" class="sticky top-8 hidden w-[180px] shrink-0 self-start pt-3 font-sans xl:block">
        <p class="m-0 mb-2.5 text-xs font-medium tracking-[0.02em] text-muted-foreground">On this page</p>
        {#each outline as item (item.id)}
          <a
            href="#{item.id}"
            class={[
              'block rounded-sm py-[5px] text-[13px] leading-snug no-underline transition-colors',
              item.level > 1 && 'pl-3',
              item.level > 2 && 'pl-6',
              activeSection === item.id
                ? 'text-primary'
                : item.level === 1
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
            ]}
            aria-current={activeSection === item.id ? 'location' : undefined}
            onclick={(event) => jump(event, item.id)}>
            {item.text}
          </a>
        {/each}
      </nav>
    {/if}
  </div>
</div>
