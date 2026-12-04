import type { Document, Folder } from '@pencilt/storage'
import { afterEach, expect, mock, setSystemTime, spyOn, test } from 'bun:test'

type NewDocument = Omit<Document, 'id' | 'createdAt' | 'updatedAt' | 'wordCount'>

class FakeFileAdapter {
  files = new Map<string, Document>()
  renameStarted = false
  renameGate: Promise<void> | null = null
  listStarted = false
  listGate: Promise<void> | null = null
  versions = new Map<string, { id: string; savedAt: string; wordCount: number; content: string }[]>()
  closed = false
  failWrites = false
  writeStarted = false
  writeGate: Promise<void> | null = null

  async close(): Promise<void> {
    this.closed = true
  }

  async getAllDocuments(): Promise<Document[]> {
    const snapshot = [...this.files.values()].map((doc) => ({ ...doc }))
    this.listStarted = true
    if (this.listGate) await this.listGate
    return snapshot
  }

  async getAllFolders(): Promise<Folder[]> {
    return []
  }

  async createDocument(input: NewDocument): Promise<Document> {
    const at = new Date().toISOString()
    const doc: Document = { ...input, id: `${input.title}.md`, createdAt: at, updatedAt: at }
    this.files.set(doc.id, doc)
    return { ...doc }
  }

  async updateDocument(id: string, updates: Partial<Document>): Promise<Document> {
    if (this.closed || this.failWrites) throw new Error('The library is closed')
    this.writeStarted = true
    if (this.writeGate) await this.writeGate
    const current = this.files.get(id)
    if (!current) throw new Error(`No file at ${id}`)
    let nextId = id
    if (updates.title && updates.title !== current.title) {
      this.renameStarted = true
      if (this.renameGate) await this.renameGate
      nextId = `${updates.title}.md`
      this.files.delete(id)
      const history = this.versions.get(id)
      if (history) {
        this.versions.set(nextId, history)
        this.versions.delete(id)
      }
    }
    const next: Document = { ...current, ...updates, id: nextId, updatedAt: new Date().toISOString() }
    this.files.set(nextId, next)
    return { ...next }
  }

  async saveVersion(documentId: string, content: string) {
    const history = this.versions.get(documentId) ?? []
    const version = {
      id: `v${history.length + 1}`,
      savedAt: new Date().toISOString(),
      wordCount: content.split(/\s+/).filter(Boolean).length,
      content
    }
    this.versions.set(documentId, [version, ...history])
    return { id: version.id, savedAt: version.savedAt, wordCount: version.wordCount }
  }

  async listVersions(documentId: string) {
    return (this.versions.get(documentId) ?? []).map(({ id, savedAt, wordCount }) => ({ id, savedAt, wordCount }))
  }

  async getVersionContent(documentId: string, versionId: string) {
    return this.versions.get(documentId)?.find((version) => version.id === versionId)?.content ?? null
  }
}

const disk = new FakeFileAdapter()
let storageEvents: { onBlocked?: () => void; onNewerVersion?: () => void } = {}

mock.module('@pencilt/storage', () => ({
  IndexedDBAdapter: function IndexedDBAdapter(events?: typeof storageEvents) {
    storageEvents = events ?? {}
    return disk
  }
}))

const store = await import('#lib/stores/library.svelte.ts')
const reload = spyOn(location, 'reload').mockImplementation(() => {})

afterEach(() => {
  reload.mockClear()
  disk.closed = false
  disk.failWrites = false
  disk.writeGate = null
})

async function until(check: () => boolean): Promise<void> {
  for (let i = 0; i < 200 && !check(); i++) await Bun.sleep(1)
  if (!check()) throw new Error('Timed out waiting for the condition')
}

test('text typed while a note is being renamed is kept and saved to the renamed file', async () => {
  await store.initLibrary()
  const note = await store.createNote(null, '# Race test\nfirst line')
  let release = (): void => {}
  disk.renameGate = new Promise((resolve) => (release = resolve))

  const renaming = store.renameNote(note.id, 'Race test')
  await until(() => disk.renameStarted)
  store.updateContent(note.id, '# Race test\nfirst line, typed during the rename')
  release()
  await renaming

  const renamed = store.activeNote()
  expect(renamed?.id).toBe('Race test.md')
  expect(renamed?.content).toBe('# Race test\nfirst line, typed during the rename')
  expect(store.library.dirty.has('Race test.md')).toBe(true)

  await store.flushSaves()
  expect(disk.files.get('Race test.md')?.content).toBe('# Race test\nfirst line, typed during the rename')
})

test('text typed while the desktop app re-reads the folder is kept', async () => {
  const id = 'Race test.md'
  let release = (): void => {}
  disk.listGate = new Promise((resolve) => (release = resolve))
  disk.listStarted = false
  Object.assign(window, { __TAURI_INTERNALS__: {} })

  const refreshing = store.refreshFromDisk()
  await until(() => disk.listStarted)
  store.updateContent(id, '# Race test\ntyped while the folder was read')
  release()
  await refreshing
  Reflect.deleteProperty(window, '__TAURI_INTERNALS__')

  expect(store.activeNote()?.content).toBe('# Race test\ntyped while the folder was read')
  await store.flushSaves()
  expect(disk.files.get(id)?.content).toBe('# Race test\ntyped while the folder was read')
})

test('editing a note keeps its earlier text as a version, at most one every 10 minutes', async () => {
  const start = Date.UTC(2026, 10, 18, 9, 0)
  setSystemTime(new Date(start))
  const note = await store.createNote(null, 'first words')
  store.updateContent(note.id, 'first words, then more')
  await store.flushSaves()

  setSystemTime(new Date(start + 5 * 60_000))
  store.updateContent(note.id, 'first words, then more, and more')
  await store.flushSaves()

  setSystemTime(new Date(start + 11 * 60_000))
  store.updateContent(note.id, 'rewritten from scratch')
  await store.flushSaves()
  setSystemTime()

  const versions = await store.listVersions(note.id)
  const texts = await Promise.all(versions.map((version) => store.versionContent(note.id, version.id)))
  expect(texts).toEqual(['first words, then more, and more', 'first words'])
})

test('restoring a version brings its text back and keeps the text it replaced', async () => {
  const note = store.activeNote()!
  const oldest = (await store.listVersions(note.id)).at(-1)!
  expect(await store.restoreVersion(note.id, oldest.id)).toBe(true)

  expect(store.activeNote()?.content).toBe('first words')
  expect(disk.files.get(note.id)?.content).toBe('first words')
  const newest = (await store.listVersions(note.id))[0]!
  expect(await store.versionContent(note.id, newest.id)).toBe('rewritten from scratch')
})

test('an empty note keeps no versions', async () => {
  const note = await store.createNote(null, '')
  store.updateContent(note.id, 'something new')
  await store.flushSaves()
  expect(await store.listVersions(note.id)).toEqual([])
})

test('a newer Pencilt in another tab takes over once this tab has saved what was typed', async () => {
  const note = await store.createNote(null, 'before the update')
  store.updateContent(note.id, 'typed just before the update')

  storageEvents.onNewerVersion?.()
  await until(() => reload.mock.calls.length > 0)

  expect(disk.closed).toBe(true)
  expect(disk.files.get(note.id)?.content).toBe('typed just before the update')
})

test('text typed while this tab hands over is saved before the tab reloads', async () => {
  const note = await store.createNote(null, 'start')
  store.updateContent(note.id, 'first change')
  let release = (): void => {}
  disk.writeGate = new Promise((resolve) => (release = resolve))
  disk.writeStarted = false

  storageEvents.onNewerVersion?.()
  await until(() => disk.writeStarted)
  store.updateContent(note.id, 'typed during the handover')
  disk.writeGate = null
  release()
  await until(() => reload.mock.calls.length > 0)

  expect(disk.files.get(note.id)?.content).toBe('typed during the handover')
})

test('a tab that cannot save during the handover keeps the text on screen instead of reloading', async () => {
  const note = await store.createNote(null, 'start')
  store.updateContent(note.id, 'not saved yet')
  disk.failWrites = true

  storageEvents.onNewerVersion?.()
  await until(() => disk.closed)
  await Bun.sleep(5)

  expect(reload).not.toHaveBeenCalled()
  expect(store.activeNote()?.content).toBe('not saved yet')
  expect(store.library.saveError).not.toBeNull()
})
