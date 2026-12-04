import MarkdownIt from 'markdown-it'
import anchor from 'markdown-it-anchor'
import { full as emoji } from 'markdown-it-emoji'
import footnote from 'markdown-it-footnote'
import toc from 'markdown-it-table-of-contents'
import taskLists from 'markdown-it-task-lists'

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '')
}

const md = new MarkdownIt({
  html: false,
  xhtmlOut: false,
  // Convert single newlines to <br> (GFM-style). Applies to both the live
  // preview and PDF export so rendering stays consistent across outputs.
  breaks: true,
  linkify: true,
  typographer: true
})

md.use(taskLists, { enabled: false, label: false })
md.use(footnote)
md.use(emoji)
md.use(anchor, { slugify })
md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n'
md.renderer.rules.table_close = () => '</table></div>\n'

md.use(toc, {
  includeLevel: [1, 2, 3, 4],
  containerClass: 'table-of-contents',
  slugify,
  markerPattern: /^\[\[toc\]\]/im
})

// Highlight.js is lazy-loaded — the full language pack is ~1MB, so we keep it
// out of the critical path. Until it loads, code blocks render as plain <pre><code>.
// Subscribers can listen via onHighlightReady() to re-render when highlighting
// becomes available.
let highlightInstalled = false
let highlightLoading: Promise<void> | null = null
const readyListeners = new Set<() => void>()

async function installHighlightPlugin(): Promise<void> {
  const [{ default: hljs }, ...langs] = await Promise.all([
    import('highlight.js/lib/core'),
    import('highlight.js/lib/languages/bash'),
    import('highlight.js/lib/languages/c'),
    import('highlight.js/lib/languages/cpp'),
    import('highlight.js/lib/languages/csharp'),
    import('highlight.js/lib/languages/css'),
    import('highlight.js/lib/languages/diff'),
    import('highlight.js/lib/languages/go'),
    import('highlight.js/lib/languages/graphql'),
    import('highlight.js/lib/languages/java'),
    import('highlight.js/lib/languages/javascript'),
    import('highlight.js/lib/languages/json'),
    import('highlight.js/lib/languages/kotlin'),
    import('highlight.js/lib/languages/markdown'),
    import('highlight.js/lib/languages/php'),
    import('highlight.js/lib/languages/plaintext'),
    import('highlight.js/lib/languages/python'),
    import('highlight.js/lib/languages/ruby'),
    import('highlight.js/lib/languages/rust'),
    import('highlight.js/lib/languages/scss'),
    import('highlight.js/lib/languages/shell'),
    import('highlight.js/lib/languages/sql'),
    import('highlight.js/lib/languages/swift'),
    import('highlight.js/lib/languages/typescript'),
    import('highlight.js/lib/languages/xml'),
    import('highlight.js/lib/languages/yaml')
  ])

  const langNames = [
    'bash',
    'c',
    'cpp',
    'csharp',
    'css',
    'diff',
    'go',
    'graphql',
    'java',
    'javascript',
    'json',
    'kotlin',
    'markdown',
    'php',
    'plaintext',
    'python',
    'ruby',
    'rust',
    'scss',
    'shell',
    'sql',
    'swift',
    'typescript',
    'xml',
    'yaml'
  ]
  langs.forEach((lang, i) => {
    const name = langNames[i]
    if (name) hljs.registerLanguage(name, (lang as { default: unknown }).default as never)
  })
  // Register HTML as an alias for xml (highlight.js exposes it that way)
  hljs.registerAliases('html', { languageName: 'xml' })
  hljs.registerAliases('ts', { languageName: 'typescript' })
  hljs.registerAliases('js', { languageName: 'javascript' })

  const { default: highlightjs } = await import('markdown-it-highlightjs/core')
  md.use(highlightjs, { hljs, auto: true, code: true })

  highlightInstalled = true
  for (const cb of readyListeners) cb()
  readyListeners.clear()
}

function ensureHighlightLoaded(): Promise<void> {
  if (highlightInstalled) return Promise.resolve()
  if (!highlightLoading) {
    const schedule =
      typeof requestIdleCallback === 'function'
        ? (cb: () => void) => requestIdleCallback(cb)
        : (cb: () => void) => setTimeout(cb, 0)
    highlightLoading = new Promise<void>((resolve) => {
      schedule(() => {
        installHighlightPlugin()
          .catch((err) => console.error('[markdown] failed to load highlight.js', err))
          .finally(resolve)
      })
    })
  }
  return highlightLoading
}

/**
 * Subscribe to be notified when syntax highlighting becomes available.
 * Returns an unsubscribe function. Fires at most once per subscription.
 *
 * Use this in the preview render path to trigger a re-render after highlight.js
 * loads in the background, so code blocks gain colour without any user action.
 */
export function onHighlightReady(callback: () => void): () => void {
  if (highlightInstalled) {
    callback()
    return () => {}
  }
  readyListeners.add(callback)
  ensureHighlightLoaded()
  return () => readyListeners.delete(callback)
}

export function parseMarkdown(source: string): string {
  // Trigger background load on first call; subsequent renders pick up
  // highlighted output once the plugin is installed.
  if (!highlightInstalled) ensureHighlightLoaded()
  return md.render(source)
}

export interface OutlineItem {
  id: string
  text: string
  level: number
}

export function getOutline(source: string): OutlineItem[] {
  const env = {}
  const tokens = md.parse(source, env)
  const items: OutlineItem[] = []
  tokens.forEach((token, index) => {
    if (token.type !== 'heading_open') return
    const level = Number(token.tag.slice(1))
    if (level > 3) return
    const inline = tokens[index + 1]
    const text = inline?.children?.map((child) => child.content).join('') ?? inline?.content ?? ''
    const id = String(token.attrGet('id') ?? slugify(text))
    if (text.trim()) items.push({ id, text: text.trim(), level })
  })
  return items
}

export interface ReadingStats {
  words: number
  minutes: number
}

export function getReadingStats(source: string): ReadingStats {
  const text = source.replace(/```[\s\S]*?```/g, ' ').replace(/[#>*_`~\-[\]()|]/g, ' ')
  const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
  return { words, minutes: words === 0 ? 0 : Math.max(1, Math.round(words / 230)) }
}

export function getTitle(source: string): string | null {
  const match = /^\s*#\s+(.+?)\s*#*\s*$/m.exec(source)
  if (!match || (match.index > 0 && source.slice(0, match.index).trim() !== '')) return null
  return match[1] ?? null
}

export function getExcerpt(source: string, max = 120): string {
  const lines = source.split('\n')
  const body: string[] = []
  let inFence = false
  for (const raw of lines) {
    const line = raw.trim()
    if (line.startsWith('```')) {
      inFence = !inFence
      continue
    }
    if (inFence || !line || /^#{1,6}\s/.test(line) || /^(-{3,}|\*{3,}|_{3,})$/.test(line)) continue
    body.push(
      line
        .replace(/^>\s?/, '')
        .replace(/^[-*+]\s+\[[ xX]\]\s+/, '')
        .replace(/^[-*+]\s+|^\d+[.)]\s+/, '')
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[*_~`]/g, '')
    )
    if (body.join(' ').length > max) break
  }
  const text = body.join(' ').replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.5 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:]+$/, '')}…`
}
