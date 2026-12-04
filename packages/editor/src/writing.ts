import { HighlightStyle, syntaxHighlighting, syntaxTree } from '@codemirror/language'
import { RangeSetBuilder, type EditorState, type Extension } from '@codemirror/state'
import { Decoration, EditorView, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view'
import { tags } from '@lezer/highlight'

export type EditorMode = 'write' | 'split' | 'compact'

const HEADING = /^(#{1,6}) /
const QUOTE = /^((?:> ?)+)/
const LIST = /^(\s*)([-*+] \[[ xX]\] |[-*+] |\d{1,9}[.)] )/
const TASK_DONE = /^\s*[-*+] \[[xX]\] /

interface LinePrefix {
  headingLevel: number
  hang: number
  indent: number
  quote: boolean
  taskDone: boolean
}

export function linePrefix(text: string): LinePrefix | null {
  const heading = HEADING.exec(text)
  if (heading) {
    const level = heading[1]?.length ?? 1
    return { headingLevel: level, hang: level + 1, indent: 0, quote: false, taskDone: false }
  }

  let offset = 0
  let quote = false
  const quoteMatch = QUOTE.exec(text)
  if (quoteMatch) {
    quote = true
    offset = quoteMatch[0].length
  }

  const list = LIST.exec(text.slice(offset))
  if (list) {
    const indent = list[1]?.length ?? 0
    const marker = list[2]?.length ?? 0
    return {
      headingLevel: 0,
      hang: offset + indent + marker,
      indent: offset ? 0 : indent,
      quote,
      taskDone: TASK_DONE.test(text.slice(offset))
    }
  }

  if (quote) return { headingLevel: 0, hang: offset, indent: 0, quote, taskDone: false }
  return null
}

function inCode(state: EditorState, pos: number): boolean {
  let node: ReturnType<ReturnType<typeof syntaxTree>['resolveInner']> | null = syntaxTree(state).resolveInner(pos, 1)
  while (node) {
    if (node.name === 'FencedCode' || node.name === 'CodeBlock' || node.name === 'HTMLBlock') return true
    node = node.parent
  }
  return false
}

const lineDecorationCache = new Map<string, Decoration>()

function lineDecoration(classes: string, style: string): Decoration {
  const key = `${classes}|${style}`
  let deco = lineDecorationCache.get(key)
  if (!deco) {
    deco = Decoration.line({ class: classes, attributes: style ? { style } : {} })
    lineDecorationCache.set(key, deco)
  }
  return deco
}

const taskDoneMark = Decoration.mark({ class: 'cm-task-done' })
const fenceLine = Decoration.line({ class: 'cm-fence' })

function buildDecorations(view: EditorView, hanging: boolean): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>()
  const { state } = view
  for (const { from, to } of view.visibleRanges) {
    let pos = from
    while (pos <= to) {
      const line = state.doc.lineAt(pos)
      if (inCode(state, line.from)) {
        builder.add(line.from, line.from, fenceLine)
      } else {
        const prefix = linePrefix(line.text)
        if (prefix) {
          const classes = [
            prefix.headingLevel ? `cm-h cm-h${prefix.headingLevel}` : '',
            prefix.quote ? 'cm-quote-line' : ''
          ]
            .filter(Boolean)
            .join(' ')
          const style = hanging ? `padding-left: ${prefix.indent}ch; text-indent: -${prefix.hang}ch` : ''
          if (classes || style) builder.add(line.from, line.from, lineDecoration(classes, style))
          if (prefix.taskDone && line.to > line.from + prefix.hang) {
            builder.add(line.from + prefix.hang, line.to, taskDoneMark)
          }
        }
      }
      if (line.to >= to) break
      pos = line.to + 1
    }
  }
  return builder.finish()
}

export function markdownLines(hanging: boolean): Extension {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet
      constructor(view: EditorView) {
        this.decorations = buildDecorations(view, hanging)
      }
      update(update: ViewUpdate) {
        if (update.docChanged || update.viewportChanged || syntaxTree(update.startState) !== syntaxTree(update.state)) {
          this.decorations = buildDecorations(update.view, hanging)
        }
      }
    },
    { decorations: (plugin) => plugin.decorations }
  )
}

const markdownHighlight = HighlightStyle.define([
  { tag: tags.heading, fontWeight: '700' },
  { tag: tags.strong, fontWeight: '700' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through' },
  { tag: tags.link, color: 'var(--primary)', textDecoration: 'underline', textUnderlineOffset: '3px' },
  { tag: tags.url, color: 'var(--paper-mark)', textDecoration: 'none' },
  { tag: tags.labelName, color: 'var(--paper-mark)', textDecoration: 'none' },
  {
    tag: tags.processingInstruction,
    color: 'var(--paper-mark)',
    fontWeight: '400',
    fontStyle: 'normal',
    textDecoration: 'none'
  },
  { tag: tags.atom, color: 'var(--paper-mark)', textDecoration: 'none' },
  { tag: tags.quote, fontStyle: 'italic' },
  { tag: tags.contentSeparator, color: 'var(--paper-mark)' },
  { tag: tags.comment, color: 'var(--paper-mark)', fontStyle: 'italic' },
  { tag: tags.monospace, color: 'var(--paper-ink)' },
  { tag: tags.keyword, color: 'var(--primary)' },
  { tag: tags.string, color: 'color-mix(in oklab, var(--paper-ink) 55%, oklch(0.6 0.13 150))' },
  { tag: tags.number, color: 'color-mix(in oklab, var(--paper-ink) 50%, oklch(0.62 0.15 40))' }
])

export const writingTheme = EditorView.theme({
  '&': {
    height: '100%',
    backgroundColor: 'transparent',
    color: 'var(--paper-ink)',
    fontSize: 'var(--writing-size, 15px)'
  },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': {
    fontFamily: 'var(--writing-font, var(--font-mono))',
    lineHeight: '1.8',
    overflowX: 'hidden'
  },
  '.cm-content': {
    boxSizing: 'content-box',
    caretColor: 'var(--primary)',
    padding: '72px clamp(56px, 8vw, 96px) 64px',
    maxWidth: '680px',
    margin: '0 auto',
    width: '100%'
  },
  '&.cm-mode-split .cm-content': {
    padding: '40px clamp(24px, 4vw, 64px) 56px',
    maxWidth: '560px',
    margin: '0'
  },
  '&.cm-mode-compact .cm-content': {
    padding: '20px 22px 96px',
    maxWidth: 'none'
  },
  '.cm-line': { padding: '0' },
  '.cm-cursor, .cm-dropCursor': { borderLeft: '2px solid var(--primary)', marginLeft: '-1px' },
  '.cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-content ::selection':
    { backgroundColor: 'var(--selection) !important' },
  '.cm-placeholder': { color: 'var(--paper-mark)', fontStyle: 'normal' },
  '.cm-h': { fontWeight: '700' },
  '.cm-h1': { fontSize: '1.6em', lineHeight: '1.35' },
  '.cm-h2': { fontSize: '1.2em', lineHeight: '1.5' },
  '.cm-h3': { fontSize: '1.07em' },
  '&.cm-mode-split .cm-h1, &.cm-mode-compact .cm-h1': { fontSize: '1.29em' },
  '&.cm-mode-split .cm-h2, &.cm-mode-compact .cm-h2': { fontSize: '1.07em' },
  '&.cm-mode-split .cm-h3, &.cm-mode-compact .cm-h3': { fontSize: '1em' },
  '.cm-quote-line': { fontStyle: 'italic' },
  '.cm-task-done': {
    color: 'var(--paper-mark)',
    textDecoration: 'line-through',
    textDecorationThickness: '1px'
  },
  '.cm-fence': { backgroundColor: 'color-mix(in oklab, var(--muted) 70%, transparent)' },
  '.cm-gutters': {
    backgroundColor: 'transparent',
    color: 'var(--paper-mark)',
    border: 'none',
    fontFamily: 'var(--font-mono)',
    fontSize: '12px'
  },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--paper-ink)' },
  '.cm-panels': {
    backgroundColor: 'var(--popover)',
    color: 'var(--popover-foreground)',
    fontFamily: 'var(--font-sans)'
  },
  '.cm-panels.cm-panels-top': { borderBottom: '1px solid var(--border)' },
  '.cm-panels.cm-panels-bottom': { borderTop: '1px solid var(--border)' },
  '.cm-search': { padding: '8px 12px', fontSize: '13px' },
  '.cm-search input, .cm-search button': {
    font: 'inherit',
    borderRadius: '8px',
    border: '1px solid var(--input)',
    backgroundColor: 'var(--background)',
    color: 'var(--foreground)',
    padding: '4px 8px'
  },
  '.cm-search label': { display: 'inline-flex', alignItems: 'center', gap: '4px' },
  '.cm-searchMatch': {
    backgroundColor: 'color-mix(in oklab, var(--primary) 18%, transparent)',
    outline: '1px solid color-mix(in oklab, var(--primary) 40%, transparent)'
  },
  '.cm-searchMatch.cm-searchMatch-selected': {
    backgroundColor: 'color-mix(in oklab, var(--primary) 32%, transparent)'
  },
  '.cm-tooltip': {
    backgroundColor: 'var(--popover)',
    color: 'var(--popover-foreground)',
    border: '1px solid var(--border)',
    borderRadius: '8px'
  },
  '.cm-foldPlaceholder': { backgroundColor: 'var(--muted)', border: 'none', color: 'var(--muted-foreground)' }
})

export const writingHighlight = syntaxHighlighting(markdownHighlight)

export function modeClass(mode: EditorMode): Extension {
  return EditorView.editorAttributes.of({ class: `cm-mode-${mode}` })
}
