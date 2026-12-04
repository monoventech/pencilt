import { EditorSelection, type EditorState } from '@codemirror/state'
import type { EditorView } from '@codemirror/view'

export type FormatCommand =
  | 'bold'
  | 'italic'
  | 'strikethrough'
  | 'code'
  | 'link'
  | 'heading'
  | 'bulletList'
  | 'orderedList'
  | 'taskList'
  | 'quote'
  | 'codeBlock'
  | 'rule'

const INLINE_MARKERS: Partial<Record<FormatCommand, string>> = {
  bold: '**',
  italic: '*',
  strikethrough: '~~',
  code: '`'
}

function isWrapped(state: EditorState, from: number, to: number, marker: string): boolean {
  const before = state.sliceDoc(Math.max(0, from - marker.length), from)
  const after = state.sliceDoc(to, to + marker.length)
  if (before !== marker || after !== marker) return false
  if (marker === '*') {
    const outerBefore = state.sliceDoc(Math.max(0, from - 2), from)
    const outerAfter = state.sliceDoc(to, to + 2)
    if (outerBefore === '**' && outerAfter === '**') {
      const triple = state.sliceDoc(Math.max(0, from - 3), from) === '***'
      return triple
    }
  }
  return true
}

export function toggleInline(view: EditorView, marker: string, placeholder = 'text'): boolean {
  const { state } = view
  const changes = state.changeByRange((range) => {
    const { from, to } = range
    const selected = state.sliceDoc(from, to)

    if (selected.length >= marker.length * 2 && selected.startsWith(marker) && selected.endsWith(marker)) {
      const inner = selected.slice(marker.length, selected.length - marker.length)
      return {
        changes: { from, to, insert: inner },
        range: EditorSelection.range(from, from + inner.length)
      }
    }

    if (isWrapped(state, from, to, marker)) {
      return {
        changes: [
          { from: from - marker.length, to: from, insert: '' },
          { from: to, to: to + marker.length, insert: '' }
        ],
        range: EditorSelection.range(from - marker.length, to - marker.length)
      }
    }

    const text = selected || placeholder
    return {
      changes: { from, to, insert: `${marker}${text}${marker}` },
      range: EditorSelection.range(from + marker.length, from + marker.length + text.length)
    }
  })
  view.dispatch(state.update(changes, { scrollIntoView: true, userEvent: 'input.format' }))
  view.focus()
  return true
}

export function isInlineActive(state: EditorState, command: FormatCommand): boolean {
  const marker = INLINE_MARKERS[command]
  if (!marker) return false
  const { from, to } = state.selection.main
  const selected = state.sliceDoc(from, to)
  if (selected.length >= marker.length * 2 && selected.startsWith(marker) && selected.endsWith(marker)) return true
  return isWrapped(state, from, to, marker)
}

export function insertLink(view: EditorView): boolean {
  const { state } = view
  const { from, to } = state.selection.main
  const selected = state.sliceDoc(from, to)
  const looksLikeUrl = /^https?:\/\/\S+$/.test(selected)

  if (looksLikeUrl) {
    view.dispatch({
      changes: { from, to, insert: `[text](${selected})` },
      selection: { anchor: from + 1, head: from + 5 },
      userEvent: 'input.format'
    })
  } else if (selected) {
    const insert = `[${selected}](url)`
    view.dispatch({
      changes: { from, to, insert },
      selection: { anchor: from + selected.length + 3, head: from + selected.length + 6 },
      userEvent: 'input.format'
    })
  } else {
    view.dispatch({
      changes: { from, to, insert: '[text](url)' },
      selection: { anchor: from + 1, head: from + 5 },
      userEvent: 'input.format'
    })
  }
  view.focus()
  return true
}

const LINE_PREFIXES: Partial<Record<FormatCommand, { prefix: string; pattern: RegExp }>> = {
  bulletList: { prefix: '- ', pattern: /^(\s*)[-*+] (?!\[[ xX]\] )/ },
  orderedList: { prefix: '1. ', pattern: /^(\s*)\d+[.)] / },
  taskList: { prefix: '- [ ] ', pattern: /^(\s*)[-*+] \[[ xX]\] / },
  quote: { prefix: '> ', pattern: /^(\s*)> ?/ }
}

const ANY_BLOCK_PREFIX = /^(\s*)(?:[-*+] \[[ xX]\] |[-*+] |\d+[.)] |> ?|#{1,6} )/

export function toggleLinePrefix(view: EditorView, command: FormatCommand): boolean {
  const spec = LINE_PREFIXES[command]
  if (!spec) return false
  const { state } = view
  const lines = new Set<number>()
  for (const range of state.selection.ranges) {
    const first = state.doc.lineAt(range.from).number
    const last = state.doc.lineAt(range.to).number
    for (let n = first; n <= last; n++) lines.add(n)
  }

  const lineList = [...lines].map((n) => state.doc.line(n))
  const allHave = lineList.every((line) => spec.pattern.test(line.text))
  const changes = lineList.map((line) => {
    if (allHave) {
      const match = spec.pattern.exec(line.text)
      const indent = match?.[1] ?? ''
      return { from: line.from + indent.length, to: line.from + (match?.[0].length ?? 0), insert: '' }
    }
    const existing = ANY_BLOCK_PREFIX.exec(line.text)
    const indent = existing?.[1] ?? /^\s*/.exec(line.text)?.[0] ?? ''
    const end = existing ? existing[0].length : indent.length
    return { from: line.from + indent.length, to: line.from + end, insert: spec.prefix }
  })

  view.dispatch({ changes, userEvent: 'input.format' })
  view.focus()
  return true
}

export function cycleHeading(view: EditorView): boolean {
  const { state } = view
  const line = state.doc.lineAt(state.selection.main.head)
  const match = /^(#{1,6}) /.exec(line.text)
  const level = match?.[1]?.length ?? 0
  const next = level >= 3 ? 0 : level + 1
  const insert = next === 0 ? '' : `${'#'.repeat(next)} `
  const existing = match ? match[0].length : (ANY_BLOCK_PREFIX.exec(line.text)?.[0].length ?? 0)
  view.dispatch({
    changes: { from: line.from, to: line.from + existing, insert },
    userEvent: 'input.format'
  })
  view.focus()
  return true
}

export function setHeading(view: EditorView, level: number): boolean {
  const { state } = view
  const line = state.doc.lineAt(state.selection.main.head)
  const match = /^(#{1,6}) /.exec(line.text)
  const insert = `${'#'.repeat(level)} `
  const existing = match ? match[0].length : 0
  view.dispatch({ changes: { from: line.from, to: line.from + existing, insert }, userEvent: 'input.format' })
  view.focus()
  return true
}

function insertBlock(view: EditorView, text: string, selectFrom: number, selectLength: number): boolean {
  const { state } = view
  const { from, to } = state.selection.main
  const line = state.doc.lineAt(from)
  const prefix = from === line.from && line.text.trim() === '' ? '' : '\n\n'
  const insert = `${prefix}${text}\n`
  const anchor = from + prefix.length + selectFrom
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor, head: anchor + selectLength },
    userEvent: 'input.format'
  })
  view.focus()
  return true
}

export function insertCodeBlock(view: EditorView, language = ''): boolean {
  const selected = view.state.sliceDoc(view.state.selection.main.from, view.state.selection.main.to)
  const body = selected || 'code'
  return insertBlock(view, `\`\`\`${language}\n${body}\n\`\`\``, 4 + language.length, body.length)
}

export function insertRule(view: EditorView): boolean {
  return insertBlock(view, '---', 3, 0)
}

export function insertTable(view: EditorView, rows = 3, cols = 3): boolean {
  const header = `| ${Array.from({ length: cols }, (_, i) => `Column ${i + 1}`).join(' | ')} |`
  const divider = `| ${Array.from({ length: cols }, () => '---').join(' | ')} |`
  const body = Array.from({ length: Math.max(1, rows - 1) }, () => `| ${Array(cols).fill('   ').join(' | ')} |`)
  return insertBlock(view, [header, divider, ...body].join('\n'), 2, 8)
}

export function runFormat(view: EditorView, command: FormatCommand): boolean {
  const marker = INLINE_MARKERS[command]
  if (marker) return toggleInline(view, marker)
  switch (command) {
    case 'link':
      return insertLink(view)
    case 'heading':
      return cycleHeading(view)
    case 'codeBlock':
      return insertCodeBlock(view)
    case 'rule':
      return insertRule(view)
    default:
      return toggleLinePrefix(view, command)
  }
}

export function lineFormatAt(state: EditorState): FormatCommand | 'heading' | null {
  const line = state.doc.lineAt(state.selection.main.head)
  if (/^\s*[-*+] \[[ xX]\] /.test(line.text)) return 'taskList'
  if (/^\s*[-*+] /.test(line.text)) return 'bulletList'
  if (/^\s*\d+[.)] /.test(line.text)) return 'orderedList'
  if (/^\s*>/.test(line.text)) return 'quote'
  if (/^#{1,6} /.test(line.text)) return 'heading'
  return null
}
