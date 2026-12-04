import { buildFolderTree, cleanName, nowIso, parentsFirst, uniqueName, type FolderRow } from '#lib/library-utils.ts'
import { isCapacitor, isTauri, shell, storageLabel } from '#lib/platform.ts'
import { toast } from '#lib/stores/toast.svelte.ts'
import { getTitle } from '@pencilt/editor'
import { IndexedDBAdapter, type Document, type Folder, type NoteVersion, type StorageAdapter } from '@pencilt/storage'
import { SvelteSet } from 'svelte/reactivity'

const FOLDER_KEY = 'pencilt:folder'
const SESSION_KEY = 'pencilt:session'
const ONBOARDED_KEY = 'pencilt:onboarded'
const LEGACY_MIGRATED_KEY = 'pencilt:legacy-migrated'
const LEGACY_COPIED_KEY = 'pencilt:legacy-copied'
const AUTOSAVE_MS = 600
const VERSION_INTERVAL_MS = 10 * 60_000

export const ALL_NOTES = 'all'

interface Session {
  activeId: string | null
  folder: string
}

let waitingForOtherTab = $state(false)
let adapter: StorageAdapter = browserLibrary()
let documents = $state<Document[]>([])
let folders = $state<Folder[]>([])
let loaded = $state(false)
let needsSetup = $state(false)
let activeId = $state<string | null>(null)
let folderFilter = $state<string>(ALL_NOTES)
let folderPath = $state<string | null>(null)
let saveError = $state<string | null>(null)
let lastSavedAt = $state<number | null>(null)
const dirty = new SvelteSet<string>()

// eslint-disable-next-line svelte/prefer-svelte-reactivity
const timers = new Map<string, ReturnType<typeof setTimeout>>()
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const savedText = new Map<string, string>()
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const versionTimes = new Map<string, number>()

function readSession(): Session {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSION_KEY) ?? '{}') as Partial<Session>
    return { activeId: raw.activeId ?? null, folder: raw.folder ?? ALL_NOTES }
  } catch {
    return { activeId: null, folder: ALL_NOTES }
  }
}

function writeSession(): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ activeId, folder: folderFilter }))
  } catch {
    // Storage may be unavailable; the session simply won't be restored.
  }
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

function browserLibrary(): IndexedDBAdapter {
  const idb: IndexedDBAdapter = new IndexedDBAdapter({
    onBlocked: () => (waitingForOtherTab = true),
    onNewerVersion: () => void handOver(idb)
  })
  return idb
}

async function handOver(idb: IndexedDBAdapter): Promise<void> {
  const inUse = adapter === idb
  try {
    for (let attempt = 0; inUse && dirty.size > 0 && attempt < 3; attempt++) await flushSaves()
  } finally {
    await idb.close()
  }
  if (inUse && dirty.size === 0) location.reload()
}

// --- getters ---

export const library = {
  get documents() {
    return documents
  },
  get folders() {
    return folders
  },
  get loaded() {
    return loaded
  },
  get waitingForOtherTab() {
    return waitingForOtherTab
  },
  get needsSetup() {
    return needsSetup
  },
  get activeId() {
    return activeId
  },
  get folderFilter() {
    return folderFilter
  },
  get folderPath() {
    return folderPath
  },
  get saveError() {
    return saveError
  },
  get lastSavedAt() {
    return lastSavedAt
  },
  get dirty() {
    return dirty
  }
}

export function activeNote(): Document | null {
  return documents.find((d) => d.id === activeId) ?? null
}

export function isOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === '1'
  } catch {
    return false
  }
}

function markOnboarded(): void {
  try {
    localStorage.setItem(ONBOARDED_KEY, '1')
  } catch {
    // Without storage the welcome screen may show again next time.
  }
}

export function showFirstRun(): boolean {
  if (!loaded) return false
  if (needsSetup) return true
  return documents.length === 0 && !isOnboarded()
}

export function locationLabel(): { label: string; detail: string } {
  if (shell() === 'desktop') return { label: storageLabel(), detail: folderPath ?? 'No folder yet' }
  if (shell() === 'phone-app') return { label: storageLabel(), detail: 'Files/Pencilt' }
  return { label: storageLabel(), detail: typeof location === 'undefined' ? 'app.pencilt.com' : location.host }
}

export function notesIn(filter: string): Document[] {
  const list = filter === ALL_NOTES ? documents : documents.filter((d) => d.folderId === filter)
  return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function folderCount(folderId: string): number {
  return documents.filter((d) => d.folderId === folderId).length
}

export function folderName(folderId: string | null): string | null {
  if (!folderId) return null
  return folders.find((f) => f.id === folderId)?.name ?? null
}

export type { FolderRow }

export function folderTree(): FolderRow[] {
  return buildFolderTree(folders)
}

// --- loading ---

async function reload(): Promise<void> {
  const [docs, flds] = await Promise.all([adapter.getAllDocuments(), adapter.getAllFolders()])
  for (const doc of docs) savedText.set(doc.id, doc.content)
  documents = docs.map((doc) => {
    const unsaved = dirty.has(doc.id) ? documents.find((d) => d.id === doc.id) : undefined
    return unsaved ? { ...doc, content: unsaved.content } : doc
  })
  folders = flds
  if (activeId && !docs.some((d) => d.id === activeId)) activeId = null
  if (folderFilter !== ALL_NOTES && !flds.some((f) => f.id === folderFilter)) folderFilter = ALL_NOTES
}

async function ensureDir(path: string): Promise<void> {
  const fs = await import('@tauri-apps/plugin-fs')
  if (!(await fs.exists(path))) await fs.mkdir(path, { recursive: true })
}

async function displayPath(path: string): Promise<string> {
  try {
    const { homeDir } = await import('@tauri-apps/api/path')
    const home = (await homeDir()).replace(/[\\/]+$/, '')
    return path.startsWith(home) ? `~${path.slice(home.length)}` : path
  } catch {
    return path
  }
}

async function useFolder(path: string): Promise<void> {
  await ensureDir(path)
  const { TauriFileSystemAdapter } = await import('@pencilt/storage/tauri')
  adapter = new TauriFileSystemAdapter(path)
  folderPath = await displayPath(path)
  try {
    localStorage.setItem(FOLDER_KEY, path)
  } catch {
    // The folder choice will be asked for again if storage is unavailable.
  }
  needsSetup = false
}

function readLegacyCopied(): Record<string, true> {
  try {
    return JSON.parse(localStorage.getItem(LEGACY_COPIED_KEY) ?? '{}') as Record<string, true>
  } catch {
    return {}
  }
}

async function migrateLegacyLibrary(): Promise<void> {
  try {
    if (localStorage.getItem(LEGACY_MIGRATED_KEY)) return
    const legacy = new IndexedDBAdapter()
    const [docs, flds] = await Promise.all([legacy.getAllDocuments(), legacy.getAllFolders()])
    if (docs.length > 0) {
      const existing = await adapter.getAllFolders()
      const copied = readLegacyCopied()
      const idMap: Record<string, string> = {}
      for (const folder of parentsFirst(flds)) {
        const parentId = folder.parentId ? (idMap[folder.parentId] ?? null) : null
        const match = existing.find((f) => f.name === folder.name && f.parentId === parentId)
        idMap[folder.id] =
          match?.id ?? (await adapter.createFolder({ name: folder.name, parentId, sortOrder: folder.sortOrder })).id
      }
      for (const doc of docs) {
        if (copied[doc.id]) continue
        await adapter.createDocument({
          title: doc.title,
          content: doc.content,
          folderId: doc.folderId ? (idMap[doc.folderId] ?? null) : null,
          isFavorite: doc.isFavorite,
          tags: doc.tags ?? [],
          sortOrder: doc.sortOrder ?? 0,
          metadata: doc.metadata ?? {}
        })
        copied[doc.id] = true
        localStorage.setItem(LEGACY_COPIED_KEY, JSON.stringify(copied))
      }
    }
    localStorage.setItem(LEGACY_MIGRATED_KEY, '1')
    localStorage.removeItem(LEGACY_COPIED_KEY)
  } catch (err) {
    console.error('[library] Could not copy notes from the previous version:', err)
    toast(
      "Couldn't copy your notes from the previous version. Pencilt will try again the next time it opens.",
      'error',
      0
    )
  }
}

export async function initLibrary(): Promise<void> {
  if (loaded) return
  const session = readSession()
  try {
    if (isTauri()) {
      const path = localStorage.getItem(FOLDER_KEY)
      if (path) {
        await useFolder(path)
        await migrateLegacyLibrary()
        await reload()
      } else {
        needsSetup = true
      }
    } else if (isCapacitor()) {
      const { CapacitorFileSystemAdapter } = await import('@pencilt/storage/capacitor')
      adapter = new CapacitorFileSystemAdapter('Pencilt')
      await reload()
    } else {
      await reload()
    }
  } catch (err) {
    console.error('[library] Failed to load notes:', err)
    saveError = errorMessage(err)
  }
  activeId = documents.some((d) => d.id === session.activeId) ? session.activeId : null
  folderFilter = folders.some((f) => f.id === session.folder) ? session.folder : ALL_NOTES
  if (!activeId && documents.length > 0) activeId = notesIn(folderFilter)[0]?.id ?? null
  waitingForOtherTab = false
  loaded = true
}

export async function refreshFromDisk(): Promise<void> {
  if (!isTauri() || !loaded || needsSetup || dirty.size > 0) return
  try {
    await reload()
  } catch (err) {
    console.error('[library] Failed to refresh notes:', err)
  }
}

// --- setup ---

export async function defaultFolder(): Promise<string> {
  const { documentDir, join } = await import('@tauri-apps/api/path')
  return join(await documentDir(), 'Pencilt')
}

export async function startWriting(): Promise<void> {
  if (isTauri() && needsSetup) {
    await useFolder(await defaultFolder())
    await migrateLegacyLibrary()
    await reload()
  }
  markOnboarded()
  if (documents.length === 0) await createNote()
  else if (!activeId) activeId = notesIn(folderFilter)[0]?.id ?? null
}

export async function chooseFolder(): Promise<boolean> {
  if (!isTauri()) return false
  const { open } = await import('@tauri-apps/plugin-dialog')
  const selected = await open({ directory: true, title: 'Choose a folder for your notes' })
  if (!selected || Array.isArray(selected)) return false
  await flushSaves()
  const firstTime = needsSetup
  await useFolder(selected)
  if (firstTime) await migrateLegacyLibrary()
  activeId = null
  folderFilter = ALL_NOTES
  await reload()
  activeId = notesIn(ALL_NOTES)[0]?.id ?? null
  markOnboarded()
  writeSession()
  return true
}

export function dismissFirstRun(): void {
  markOnboarded()
}

// --- selection ---

export function openNote(id: string | null): void {
  activeId = id
  writeSession()
}

export function setFolderFilter(filter: string): void {
  folderFilter = filter
  writeSession()
}

// --- notes ---

function uniqueTitle(base: string, folderId: string | null, exceptId?: string): string {
  return uniqueName(
    base,
    documents.filter((d) => d.folderId === folderId && d.id !== exceptId).map((d) => d.title)
  )
}

function replaceDoc(oldId: string, next: Document): void {
  const current = documents.find((d) => d.id === oldId)
  const doc = current ? { ...next, content: current.content } : next
  documents = [...documents.filter((d) => d.id !== oldId && d.id !== next.id), doc]
  if (activeId === oldId) activeId = next.id
  if (oldId !== next.id) {
    clearTimeout(timers.get(oldId))
    timers.delete(oldId)
    dirty.delete(oldId)
    const lastVersion = versionTimes.get(oldId)
    if (lastVersion !== undefined) versionTimes.set(next.id, lastVersion)
    versionTimes.delete(oldId)
    savedText.delete(oldId)
  }
  savedText.set(next.id, next.content)
  if (doc.content !== next.content) scheduleSave(next.id)
  writeSession()
}

export async function createNote(folderId?: string | null, content = ''): Promise<Document> {
  const target = folderId === undefined ? (folderFilter === ALL_NOTES ? null : folderFilter) : folderId
  const doc = await adapter.createDocument({
    title: uniqueTitle('Untitled', target),
    content,
    folderId: target,
    isFavorite: false,
    tags: [],
    sortOrder: 0,
    metadata: {}
  })
  documents = [...documents, doc]
  savedText.set(doc.id, doc.content)
  activeId = doc.id
  markOnboarded()
  writeSession()
  return doc
}

export async function renameNote(id: string, title: string): Promise<void> {
  const doc = documents.find((d) => d.id === id)
  const clean = cleanName(title)
  if (!doc || !clean || clean === doc.title) return
  await saveNow(id)
  const updated = await adapter.updateDocument(id, { title: uniqueTitle(clean, doc.folderId, id) })
  replaceDoc(id, updated)
}

export async function moveNote(id: string, folderId: string | null): Promise<void> {
  const doc = documents.find((d) => d.id === id)
  if (!doc || doc.folderId === folderId) return
  await saveNow(id)
  const title = uniqueTitle(doc.title, folderId, id)
  const updated = await adapter.updateDocument(id, { folderId, ...(title !== doc.title ? { title } : {}) })
  replaceDoc(id, updated)
}

export async function duplicateNote(id: string): Promise<Document | null> {
  const doc = documents.find((d) => d.id === id)
  if (!doc) return null
  await saveNow(id)
  const copy = await adapter.createDocument({
    title: uniqueTitle(`${doc.title} copy`, doc.folderId),
    content: doc.content,
    folderId: doc.folderId,
    isFavorite: false,
    tags: [...(doc.tags ?? [])],
    sortOrder: 0,
    metadata: { ...(doc.metadata ?? {}) }
  })
  documents = [...documents, copy]
  savedText.set(copy.id, copy.content)
  activeId = copy.id
  writeSession()
  return copy
}

export async function deleteNote(id: string): Promise<void> {
  const timer = timers.get(id)
  if (timer) clearTimeout(timer)
  timers.delete(id)
  dirty.delete(id)
  await adapter.deleteDocument(id)
  savedText.delete(id)
  versionTimes.delete(id)
  const nextList = notesIn(folderFilter).filter((d) => d.id !== id)
  documents = documents.filter((d) => d.id !== id)
  if (activeId === id) activeId = nextList[0]?.id ?? null
  writeSession()
}

async function autoTitle(id: string): Promise<void> {
  const doc = documents.find((d) => d.id === id)
  if (!doc || !/^Untitled( \d+)?$/.test(doc.title)) return
  const heading = getTitle(doc.content)
  if (heading && heading.length <= 120) await renameNote(id, heading)
}

export function updateContent(id: string, content: string): void {
  const index = documents.findIndex((d) => d.id === id)
  const current = documents[index]
  if (index === -1 || !current || current.content === content) return
  documents[index] = { ...current, content, updatedAt: nowIso() }
  scheduleSave(id)
}

function scheduleSave(id: string): void {
  dirty.add(id)
  clearTimeout(timers.get(id))
  timers.set(
    id,
    setTimeout(() => {
      timers.delete(id)
      void saveNow(id).then(() => autoTitle(id))
    }, AUTOSAVE_MS)
  )
}

export async function saveNow(id: string): Promise<void> {
  const timer = timers.get(id)
  if (timer) clearTimeout(timer)
  timers.delete(id)
  if (!dirty.has(id)) return
  const doc = documents.find((d) => d.id === id)
  if (!doc) return
  try {
    await keepVersion(id, doc.content)
    const updated = await adapter.updateDocument(id, { content: doc.content })
    savedText.set(id, doc.content)
    const latest = documents.find((d) => d.id === id)
    if (latest && latest.content === doc.content) {
      documents = documents.map((d) => (d.id === id ? { ...updated, content: latest.content } : d))
      dirty.delete(id)
    }
    saveError = null
    lastSavedAt = Date.now()
  } catch (err) {
    saveError = errorMessage(err)
    console.error('[library] Save failed:', err)
  }
}

export async function flushSaves(): Promise<void> {
  await Promise.all([...dirty].map((id) => saveNow(id)))
}

// --- version history ---

async function keepVersion(id: string, next: string, force = false): Promise<void> {
  const previous = savedText.get(id)
  if (!previous?.trim() || previous === next) return
  try {
    if (!force) {
      if (!versionTimes.has(id)) {
        const [latest] = await adapter.listVersions(id)
        versionTimes.set(id, latest ? Date.parse(latest.savedAt) : 0)
      }
      if (Date.now() - (versionTimes.get(id) ?? 0) < VERSION_INTERVAL_MS) return
    }
    await adapter.saveVersion(id, previous)
    versionTimes.set(id, Date.now())
  } catch (err) {
    console.error('[library] Could not keep a version:', err)
  }
}

export function listVersions(id: string): Promise<NoteVersion[]> {
  return adapter.listVersions(id)
}

export function versionContent(id: string, versionId: string): Promise<string | null> {
  return adapter.getVersionContent(id, versionId)
}

export async function restoreVersion(id: string, versionId: string): Promise<boolean> {
  const content = await adapter.getVersionContent(id, versionId)
  if (content === null || !documents.some((d) => d.id === id)) return false
  await saveNow(id)
  await keepVersion(id, content, true)
  updateContent(id, content)
  await saveNow(id)
  return !dirty.has(id)
}

// --- folders ---

export async function createFolder(name: string, parentId: string | null = null): Promise<Folder> {
  const finalName = uniqueName(
    cleanName(name) || 'New folder',
    folders.filter((f) => f.parentId === parentId).map((f) => f.name)
  )
  const folder = await adapter.createFolder({ name: finalName, parentId, sortOrder: 0 })
  folders = [...folders, folder]
  return folder
}

export async function renameFolder(id: string, name: string): Promise<void> {
  const clean = cleanName(name)
  const folder = folders.find((f) => f.id === id)
  if (!folder || !clean || clean === folder.name) return
  await flushSaves()
  const active = activeNote()
  const updated = await adapter.updateFolder(id, { name: clean })
  if (updated.id !== id) {
    await reload()
    if (folderFilter === id) folderFilter = updated.id
    if (active && !activeId) {
      activeId = documents.find((d) => d.title === active.title && d.content === active.content)?.id ?? null
    }
  } else {
    folders = folders.map((f) => (f.id === id ? updated : f))
  }
  writeSession()
}

export async function deleteFolder(id: string): Promise<void> {
  await flushSaves()
  await adapter.deleteFolder(id, false)
  if (folderFilter === id) folderFilter = ALL_NOTES
  await reload()
  writeSession()
}

// --- import and export ---

const IMPORTABLE = /\.(md|markdown|mdown|txt)$/i

export async function importFiles(files: Iterable<File>): Promise<number> {
  const target = folderFilter === ALL_NOTES ? null : folderFilter
  let count = 0
  let last: Document | null = null
  for (const file of files) {
    if (!IMPORTABLE.test(file.name)) continue
    const content = await file.text()
    const title = uniqueTitle(file.name.replace(IMPORTABLE, '').trim() || 'Untitled', target)
    last = await adapter.createDocument({
      title,
      content,
      folderId: target,
      isFavorite: false,
      tags: [],
      sortOrder: 0,
      metadata: {}
    })
    documents = [...documents, last]
    count++
  }
  if (last) {
    activeId = last.id
    markOnboarded()
    writeSession()
  }
  return count
}

export async function exportLibrary(): Promise<{ documents: Document[]; folders: Folder[] }> {
  await flushSaves()
  return adapter.exportAllDocuments()
}
