import { exportAllNotes, exportNote, type ExportKind } from '#lib/export.ts'
import { allPapers, currentPaper } from '#lib/paper.ts'
import { isTauri, shell } from '#lib/platform.ts'
import { openDialog } from '#lib/stores/dialogs.svelte.ts'
import {
  activeNote,
  ALL_NOTES,
  chooseFolder,
  createNote,
  duplicateNote,
  importFiles,
  library
} from '#lib/stores/library.svelte.ts'
import { getPrefs, setPref, type ViewMode, type WindowTheme } from '#lib/stores/prefs.svelte.ts'
import { bindingFor } from '#lib/stores/shortcuts.svelte.ts'
import { dismissToast, toast } from '#lib/stores/toast.svelte.ts'
import { setPhoneScreen, setView, toggleLibrary, ui } from '#lib/stores/ui.svelte.ts'
import { goto } from '$app/navigation'
import { resolve } from '$app/paths'

export type CommandIcon =
  | 'pdf'
  | 'html'
  | 'markdown'
  | 'image'
  | 'note'
  | 'folder'
  | 'write'
  | 'split'
  | 'read'
  | 'library'
  | 'settings'
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'paper'
  | 'rename'
  | 'move'
  | 'copy'
  | 'trash'
  | 'history'
  | 'epub'
  | 'import'
  | 'download'
  | 'update'
  | 'keyboard'

export interface Command {
  id: string
  label: string
  icon: CommandIcon
  hint?: string
  shortcut?: string
  keywords?: string
  run: () => unknown
}

const EXPORT_LABELS: Record<ExportKind, string> = {
  pdf: 'Export as PDF',
  html: 'Export as HTML',
  markdown: 'Export as Markdown',
  image: 'Export as image',
  epub: 'Export as EPUB'
}

const EXPORT_DONE: Record<ExportKind, string> = {
  pdf: 'PDF saved.',
  html: 'HTML saved.',
  markdown: 'Markdown saved.',
  image: 'Image saved.',
  epub: 'EPUB saved.'
}

const BUILDING: Partial<Record<ExportKind, string>> = {
  pdf: 'Building the PDF.',
  image: 'Building the image.'
}

let exporting = false

export async function runExport(kind: ExportKind): Promise<void> {
  const note = activeNote()
  if (!note) {
    toast('Open a note first.')
    return
  }
  if (exporting) return
  exporting = true
  try {
    const saved = await exportNote(note, kind, () => {
      const id = toast(BUILDING[kind] ?? 'Exporting.', 'default', 0)
      return () => dismissToast(id)
    })
    if (saved && shell() !== 'phone-app') toast(EXPORT_DONE[kind])
  } catch (err) {
    console.error('[export]', err)
    toast(`Couldn't export that note. ${err instanceof Error ? err.message : ''}`.trim(), 'error')
  } finally {
    exporting = false
  }
}

export function pickImportFiles(): void {
  const input = document.createElement('input')
  input.type = 'file'
  input.multiple = true
  input.accept = '.md,.markdown,.mdown,.txt,text/markdown,text/plain'
  input.addEventListener('change', async () => {
    const files = Array.from(input.files ?? [])
    if (files.length === 0) return
    const count = await importFiles(files)
    if (count === 0) toast('Nothing to import. Choose .md or .txt files.', 'error')
    else toast(count === 1 ? 'Imported 1 note.' : `Imported ${count} notes.`)
    if (count > 0 && ui.phone) setPhoneScreen('note')
  })
  input.click()
}

export async function newNote(): Promise<void> {
  try {
    await createNote()
    if (ui.view === 'read') setView('write')
    if (ui.phone) setPhoneScreen('note')
  } catch (err) {
    console.error('[library] New note failed:', err)
    toast("Couldn't create a note. Try again.", 'error')
  }
}

export function openSettings(tab?: string): void {
  if (!tab) {
    void goto(resolve('/settings'))
    return
  }
  // eslint-disable-next-line svelte/no-navigation-without-resolve
  void goto(`${resolve('/settings')}?tab=${tab}`)
}

const THEME_LABELS: Record<WindowTheme, string> = {
  light: 'Use the light window',
  dark: 'Use the dark window',
  system: 'Match the system theme'
}

const VIEW_LABELS: Record<ViewMode, string> = { write: 'Write', split: 'Split', read: 'Read' }

export function getCommands(): Command[] {
  const note = activeNote()
  const prefs = getPrefs()
  const paperName = currentPaper().name
  const commands: Command[] = [
    { id: 'newNote', label: 'New note', icon: 'note', shortcut: bindingFor('newNote'), run: newNote },
    {
      id: 'newFolder',
      label: 'New folder',
      icon: 'folder',
      shortcut: bindingFor('newFolder'),
      run: () => openDialog({ kind: 'newFolder', parentId: null })
    }
  ]

  if (note) {
    const exports: ExportKind[] = ['pdf', 'html', 'markdown', 'image', 'epub']
    for (const kind of exports) {
      commands.push({
        id: `export-${kind}`,
        label: kind === 'image' && shell() === 'phone-app' ? 'Share as image' : EXPORT_LABELS[kind],
        icon: kind,
        hint:
          kind === 'pdf'
            ? `Paper: ${paperName}`
            : kind === 'markdown'
              ? '.md, unchanged'
              : kind === 'epub'
                ? 'For e-readers'
                : undefined,
        shortcut: kind === 'pdf' ? bindingFor('exportPdf') : undefined,
        keywords: 'export save download share',
        run: () => runExport(kind)
      })
    }
  }

  for (const view of ['write', 'split', 'read'] as ViewMode[]) {
    if (ui.phone && view === 'split') continue
    if (view === ui.view) continue
    commands.push({
      id: `view-${view}`,
      label: `Switch to ${VIEW_LABELS[view]}`,
      icon: view,
      shortcut: bindingFor(`view${VIEW_LABELS[view]}`),
      keywords: 'view mode',
      run: () => setView(view)
    })
  }

  if (!ui.phone) {
    commands.push({
      id: 'toggleLibrary',
      label: ui.libraryOpen ? 'Hide the library' : 'Show the library',
      icon: 'library',
      shortcut: bindingFor('toggleLibrary'),
      keywords: 'sidebar focus',
      run: toggleLibrary
    })
  }

  if (note) {
    commands.push(
      {
        id: 'rename',
        label: 'Rename note',
        icon: 'rename',
        shortcut: 'f2',
        run: () => openDialog({ kind: 'renameNote', id: note.id })
      },
      {
        id: 'move',
        label: 'Move note to a folder',
        icon: 'move',
        run: () => openDialog({ kind: 'moveNote', id: note.id })
      },
      {
        id: 'duplicate',
        label: 'Duplicate note',
        icon: 'copy',
        shortcut: bindingFor('duplicateNote'),
        run: () => duplicateNote(note.id)
      },
      {
        id: 'history',
        label: 'Version history',
        icon: 'history',
        keywords: 'versions restore earlier draft undo',
        run: () => openDialog({ kind: 'history', id: note.id })
      },
      { id: 'delete', label: 'Delete note', icon: 'trash', run: () => openDialog({ kind: 'deleteNote', id: note.id }) }
    )
  }

  const folder = library.folderFilter !== ALL_NOTES ? library.folderFilter : null
  if (folder) {
    commands.push({
      id: 'exportBook',
      label: 'Export this folder as a book',
      icon: 'epub',
      keywords: 'book epub pdf html chapters export folder',
      run: () => openDialog({ kind: 'exportBook', folderId: folder })
    })
  }

  for (const theme of ['light', 'dark', 'system'] as WindowTheme[]) {
    if (theme === prefs.theme) continue
    commands.push({
      id: `theme-${theme}`,
      label: THEME_LABELS[theme],
      icon: theme === 'light' ? 'sun' : theme === 'dark' ? 'moon' : 'monitor',
      keywords: 'theme appearance window dark light',
      run: () => setPref('theme', theme)
    })
  }

  for (const paper of allPapers()) {
    if (paper.id === prefs.paper) continue
    commands.push({
      id: `paper-${paper.id}`,
      label: `Read on ${paper.name} paper`,
      icon: 'paper',
      hint: paper.blurb,
      keywords: 'paper theme reading style',
      run: () => setPref('paper', paper.id)
    })
  }

  commands.push(
    { id: 'import', label: 'Import notes', icon: 'import', keywords: 'open markdown files', run: pickImportFiles },
    {
      id: 'settings',
      label: 'Open settings',
      icon: 'settings',
      shortcut: bindingFor('settings'),
      keywords: 'preferences appearance',
      run: () => openSettings()
    },
    {
      id: 'shortcuts',
      label: 'Show keyboard shortcuts',
      icon: 'keyboard',
      keywords: 'keys help',
      run: () => openSettings('shortcuts')
    }
  )

  if (isTauri()) {
    commands.push({
      id: 'folder',
      label: 'Open a different folder',
      icon: 'folder',
      hint: library.folderPath ?? undefined,
      keywords: 'workspace location',
      run: async () => {
        if (await chooseFolder()) toast('Opened the folder.')
      }
    })
    commands.push({
      id: 'updates',
      label: 'Check for updates',
      icon: 'update',
      run: () => openSettings('about')
    })
  } else if (library.documents.length > 0) {
    commands.push({
      id: 'exportAll',
      label: 'Download all notes',
      icon: 'download',
      hint: '.zip of .md files',
      keywords: 'backup export zip',
      run: async () => {
        try {
          await exportAllNotes()
        } catch (err) {
          console.error('[export]', err)
          toast("Couldn't build the download. Try again.", 'error')
        }
      }
    })
  }

  return commands
}
