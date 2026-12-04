<script lang="ts">
  import FormatBar from '#lib/components/app/FormatBar.svelte'
  import { saveNow, updateContent } from '#lib/stores/library.svelte.ts'
  import { getPrefs } from '#lib/stores/prefs.svelte.ts'
  import type { EditorView } from '@codemirror/view'
  import { createEditor, type EditorInstance, type EditorMode } from '@pencilt/editor'
  import type { Document } from '@pencilt/storage'
  import { fontStack } from '@pencilt/ui'
  import { onDestroy, untrack } from 'svelte'

  interface Props {
    note: Document
    mode: EditorMode
    onscroll?: (ratio: number) => void
    oninstance?: (instance: EditorInstance | null) => void
    onupdate?: (view: EditorView) => void
  }

  let { note, mode, onscroll, oninstance, onupdate }: Props = $props()

  const prefs = $derived(getPrefs())
  let host: HTMLDivElement | undefined = $state()
  let instance: EditorInstance | null = null
  let currentId: string | null = null
  let selection = $state<{ view: EditorView; from: number; to: number } | null>(null)

  const fontSize = $derived(
    mode === 'compact' ? Math.max(prefs.writingSize, 16) : mode === 'split' ? prefs.writingSize - 1 : prefs.writingSize
  )

  function mount(target: HTMLDivElement, doc: Document) {
    instance?.destroy()
    selection = null
    const id = doc.id
    instance = createEditor({
      parent: target,
      doc: doc.content,
      mode,
      fontFamily: fontStack(prefs.writingFont, 'writing'),
      fontSize,
      lineNumbers: prefs.lineNumbers,
      spellcheck: prefs.spellcheck,
      placeholder: 'Start writing. Markdown works as you type.',
      onChange: (content) => updateContent(currentId ?? id, content),
      onSave: () => void saveNow(currentId ?? id),
      onSelection: (range, view) => {
        selection = range.empty ? null : { view, from: range.from, to: range.to }
        onupdate?.(view)
      }
    })
    currentId = id
    instance.view.scrollDOM.addEventListener(
      'scroll',
      () => {
        const el = instance?.view.scrollDOM
        if (!el) return
        const range = el.scrollHeight - el.clientHeight
        onscroll?.(range > 0 ? el.scrollTop / range : 0)
      },
      { passive: true }
    )
    oninstance?.(instance)
  }

  $effect(() => {
    const target = host
    const id = note.id
    if (!target) return
    untrack(() => {
      if (instance && currentId === id) return
      if (instance && currentId && note.content === instance.getDoc()) {
        currentId = id
        return
      }
      mount(target, note)
    })
  })

  $effect(() => {
    const content = note.content
    untrack(() => {
      if (instance && !instance.view.hasFocus && content !== instance.getDoc()) instance.setDoc(content)
    })
  })

  $effect(() => instance?.setMode(mode))
  $effect(() => instance?.setFont(fontStack(prefs.writingFont, 'writing'), fontSize))
  $effect(() => instance?.setLineNumbers(prefs.lineNumbers))
  $effect(() => instance?.setSpellcheck(prefs.spellcheck))

  onDestroy(() => {
    if (currentId) void saveNow(currentId)
    instance?.destroy()
    instance = null
    oninstance?.(null)
  })
</script>

<div bind:this={host} class="h-full min-h-0 w-full" data-testid="editor"></div>

{#if selection && prefs.formatBar && mode !== 'compact'}
  <FormatBar view={selection.view} from={selection.from} to={selection.to} />
{/if}
