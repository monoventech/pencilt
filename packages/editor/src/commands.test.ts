import { EditorSelection, EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { afterEach, describe, expect, test } from 'bun:test'
import { cycleHeading, insertLink, lineFormatAt, runFormat, toggleInline, toggleLinePrefix } from './commands'

let view: EditorView | null = null

function editor(doc: string, anchor: number, head = anchor): EditorView {
  view = new EditorView({
    state: EditorState.create({ doc, selection: EditorSelection.single(anchor, head) }),
    parent: document.body
  })
  return view
}

afterEach(() => {
  view?.destroy()
  view = null
})

describe('inline formatting', () => {
  test('wraps the selection in bold markers', () => {
    const v = editor('a plain file', 2, 7)
    toggleInline(v, '**')
    expect(v.state.doc.toString()).toBe('a **plain** file')
    expect(v.state.sliceDoc(v.state.selection.main.from, v.state.selection.main.to)).toBe('plain')
  })

  test('unwraps when the markers sit around the selection', () => {
    const v = editor('a **plain** file', 4, 9)
    toggleInline(v, '**')
    expect(v.state.doc.toString()).toBe('a plain file')
  })

  test('italic inside bold adds a single asterisk pair', () => {
    const v = editor('**word**', 2, 6)
    toggleInline(v, '*')
    expect(v.state.doc.toString()).toBe('***word***')
  })

  test('inserts a placeholder when nothing is selected', () => {
    const v = editor('', 0)
    runFormat(v, 'code')
    expect(v.state.doc.toString()).toBe('`text`')
  })

  test('links wrap the selected words', () => {
    const v = editor('walking', 0, 7)
    insertLink(v)
    expect(v.state.doc.toString()).toBe('[walking](url)')
    expect(v.state.sliceDoc(v.state.selection.main.from, v.state.selection.main.to)).toBe('url')
  })
})

describe('line formatting', () => {
  test('turns a line into a task and back', () => {
    const v = editor('Find a better title.', 3)
    toggleLinePrefix(v, 'taskList')
    expect(v.state.doc.toString()).toBe('- [ ] Find a better title.')
    toggleLinePrefix(v, 'taskList')
    expect(v.state.doc.toString()).toBe('Find a better title.')
  })

  test('switches a bullet to a quote instead of stacking prefixes', () => {
    const v = editor('- a thought', 4)
    toggleLinePrefix(v, 'quote')
    expect(v.state.doc.toString()).toBe('> a thought')
  })

  test('heading cycles through levels one to three, then off', () => {
    const v = editor('Title', 0)
    cycleHeading(v)
    expect(v.state.doc.toString()).toBe('# Title')
    cycleHeading(v)
    cycleHeading(v)
    expect(v.state.doc.toString()).toBe('### Title')
    cycleHeading(v)
    expect(v.state.doc.toString()).toBe('Title')
  })

  test('reports the format of the current line', () => {
    expect(lineFormatAt(editor('- [x] done', 2).state)).toBe('taskList')
  })
})
