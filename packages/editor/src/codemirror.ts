import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { markdown, markdownKeymap, markdownLanguage } from '@codemirror/lang-markdown'
import { indentOnInput } from '@codemirror/language'
import { highlightSelectionMatches, search, searchKeymap } from '@codemirror/search'
import { Compartment, EditorState, type Extension } from '@codemirror/state'
import {
  drawSelection,
  dropCursor,
  EditorView,
  keymap,
  lineNumbers,
  placeholder as placeholderExtension,
  rectangularSelection
} from '@codemirror/view'
import { GFM } from '@lezer/markdown'
import { insertCodeBlock, insertLink, runFormat, toggleInline, type FormatCommand } from './commands'
import { markdownLines, modeClass, writingHighlight, writingTheme, type EditorMode } from './writing'

export interface SelectionInfo {
  from: number
  to: number
  empty: boolean
}

export interface EditorOptions {
  parent: HTMLElement
  doc?: string
  mode?: EditorMode
  fontFamily?: string
  fontSize?: number
  lineNumbers?: boolean
  spellcheck?: boolean
  placeholder?: string
  onChange?: (doc: string) => void
  onSelection?: (selection: SelectionInfo, view: EditorView) => void
  onSave?: () => void
}

export interface EditorInstance {
  view: EditorView
  getDoc(): string
  setDoc(doc: string): void
  setMode(mode: EditorMode): void
  setFont(fontFamily: string, fontSize: number): void
  setLineNumbers(on: boolean): void
  setSpellcheck(on: boolean): void
  format(command: FormatCommand): void
  focus(): void
  destroy(): void
}

function fontStyle(fontFamily: string, fontSize: number): Extension {
  return EditorView.editorAttributes.of({
    style: `--writing-font: ${fontFamily}; --writing-size: ${fontSize}px`
  })
}

function contentAttributes(spellcheck: boolean): Extension {
  return EditorView.contentAttributes.of({
    spellcheck: spellcheck ? 'true' : 'false',
    autocorrect: spellcheck ? 'on' : 'off',
    autocapitalize: 'sentences',
    'aria-label': 'Note text, markdown',
    'aria-multiline': 'true',
    tabindex: '0'
  })
}

export function createEditor(options: EditorOptions): EditorInstance {
  const {
    parent,
    doc = '',
    mode = 'write',
    fontFamily = 'var(--font-mono)',
    fontSize = 15,
    lineNumbers: showLineNumbers = false,
    spellcheck = true,
    placeholder = 'Start writing',
    onChange,
    onSelection,
    onSave
  } = options

  const modeCompartment = new Compartment()
  const fontCompartment = new Compartment()
  const gutterCompartment = new Compartment()
  const spellCompartment = new Compartment()

  const modeExtensions = (m: EditorMode): Extension => [modeClass(m), markdownLines(m === 'write')]

  const formattingKeymap = keymap.of([
    { key: 'Mod-b', run: (v) => toggleInline(v, '**') },
    { key: 'Mod-i', run: (v) => toggleInline(v, '*') },
    { key: 'Mod-e', run: (v) => toggleInline(v, '`') },
    { key: 'Mod-Shift-x', run: (v) => toggleInline(v, '~~') },
    { key: 'Mod-k', run: insertLink },
    { key: 'Mod-Shift-k', run: (v) => insertCodeBlock(v) },
    { key: 'Mod-Shift-8', run: (v) => runFormat(v, 'bulletList') },
    { key: 'Mod-Shift-7', run: (v) => runFormat(v, 'orderedList') },
    { key: 'Mod-Shift-9', run: (v) => runFormat(v, 'taskList') },
    { key: 'Mod-Shift-.', run: (v) => runFormat(v, 'quote') },
    {
      key: 'Mod-s',
      preventDefault: true,
      run: () => {
        onSave?.()
        return true
      }
    }
  ])

  const listeners = EditorView.updateListener.of((update) => {
    if (update.docChanged) onChange?.(update.state.doc.toString())
    if (update.selectionSet || update.docChanged || update.focusChanged) {
      const range = update.state.selection.main
      onSelection?.({ from: range.from, to: range.to, empty: range.empty || !update.view.hasFocus }, update.view)
    }
  })

  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        markdown({ base: markdownLanguage, extensions: [GFM], addKeymap: false }),
        history(),
        drawSelection(),
        dropCursor(),
        rectangularSelection(),
        indentOnInput(),
        closeBrackets(),
        highlightSelectionMatches(),
        search({ top: true }),
        EditorView.lineWrapping,
        placeholderExtension(placeholder),
        writingTheme,
        writingHighlight,
        formattingKeymap,
        keymap.of([
          ...markdownKeymap,
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...historyKeymap,
          ...searchKeymap,
          indentWithTab
        ]),
        modeCompartment.of(modeExtensions(mode)),
        fontCompartment.of(fontStyle(fontFamily, fontSize)),
        gutterCompartment.of(showLineNumbers ? lineNumbers() : []),
        spellCompartment.of(contentAttributes(spellcheck)),
        listeners
      ]
    })
  })

  let currentFamily = fontFamily
  let currentSize = fontSize

  return {
    view,
    getDoc: () => view.state.doc.toString(),
    setDoc(next) {
      if (next === view.state.doc.toString()) return
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } })
    },
    setMode(next) {
      view.dispatch({ effects: modeCompartment.reconfigure(modeExtensions(next)) })
    },
    setFont(family, size) {
      if (family === currentFamily && size === currentSize) return
      currentFamily = family
      currentSize = size
      view.dispatch({ effects: fontCompartment.reconfigure(fontStyle(family, size)) })
    },
    setLineNumbers(on) {
      view.dispatch({ effects: gutterCompartment.reconfigure(on ? lineNumbers() : []) })
    },
    setSpellcheck(on) {
      view.dispatch({ effects: spellCompartment.reconfigure(contentAttributes(on)) })
    },
    format(command) {
      runFormat(view, command)
    },
    focus: () => view.focus(),
    destroy: () => view.destroy()
  }
}
