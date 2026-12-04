import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test'
import { IDBFactory } from 'fake-indexeddb'
import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { IndexedDBAdapter } from './indexeddb'
import { DB_NAME, DB_VERSION } from './migrations'
import { MAX_VERSIONS } from './types'

const note = { folderId: null, isFavorite: false, tags: [], sortOrder: 0, metadata: {} }

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
})

afterEach(() => {
  setSystemTime()
})

function at(minute: number): void {
  setSystemTime(new Date(Date.UTC(2026, 10, 18, 9, minute)))
}

describe('IndexedDB version history', () => {
  test('keeps versions newest first, with word counts and their text', async () => {
    const adapter = new IndexedDBAdapter()
    const doc = await adapter.createDocument({ ...note, title: 'Draft', content: 'now' })
    at(1)
    await adapter.saveVersion(doc.id, 'first draft')
    at(2)
    await adapter.saveVersion(doc.id, 'the second draft')

    const versions = await adapter.listVersions(doc.id)
    expect(versions.map((v) => v.wordCount)).toEqual([3, 2])
    expect(versions[0]?.savedAt).toBe('2026-11-18T09:02:00.000Z')
    expect(await adapter.getVersionContent(doc.id, versions[1]!.id)).toBe('first draft')
  })

  test(`keeps only the newest ${MAX_VERSIONS} versions of a note`, async () => {
    const adapter = new IndexedDBAdapter()
    const doc = await adapter.createDocument({ ...note, title: 'Long', content: '' })
    for (let minute = 0; minute < MAX_VERSIONS + 2; minute++) {
      at(minute)
      await adapter.saveVersion(doc.id, `draft ${minute}`)
    }

    const versions = await adapter.listVersions(doc.id)
    expect(versions).toHaveLength(MAX_VERSIONS)
    expect(await adapter.getVersionContent(doc.id, versions.at(-1)!.id)).toBe('draft 2')
  })

  test('each note sees only its own versions', async () => {
    const adapter = new IndexedDBAdapter()
    const a = await adapter.createDocument({ ...note, title: 'A', content: '' })
    const b = await adapter.createDocument({ ...note, title: 'B', content: '' })
    await adapter.saveVersion(a.id, 'about a')

    expect(await adapter.listVersions(b.id)).toEqual([])
    expect(await adapter.getVersionContent(b.id, (await adapter.listVersions(a.id))[0]!.id)).toBeNull()
  })

  test('deleting a note deletes its versions', async () => {
    const adapter = new IndexedDBAdapter()
    const doc = await adapter.createDocument({ ...note, title: 'Gone', content: '' })
    await adapter.saveVersion(doc.id, 'old words')
    await adapter.deleteDocument(doc.id)

    expect(await adapter.listVersions(doc.id)).toEqual([])
  })

  test('deleting a folder with its notes deletes their versions', async () => {
    const adapter = new IndexedDBAdapter()
    const folder = await adapter.createFolder({ name: 'Work', parentId: null, sortOrder: 0 })
    const doc = await adapter.createDocument({ ...note, folderId: folder.id, title: 'Memo', content: '' })
    await adapter.saveVersion(doc.id, 'memo draft')
    await adapter.deleteFolder(folder.id, true)

    expect(await adapter.listVersions(doc.id)).toEqual([])
  })

  test('opening a library from before version history keeps its notes', async () => {
    const old = await openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore('documents', { keyPath: 'id' }).createIndex('by-folder', 'folderId')
        db.createObjectStore('folders', { keyPath: 'id' })
        db.createObjectStore('settings')
      }
    })
    await old.put('documents', { ...note, id: 'kept', title: 'Kept', content: 'still here' })
    old.close()

    const adapter = new IndexedDBAdapter()
    expect((await adapter.getDocument('kept'))?.content).toBe('still here')
    await adapter.saveVersion('kept', 'an older line')
    expect(await adapter.listVersions('kept')).toHaveLength(1)
  })
})

describe('IndexedDB with Pencilt open in other tabs', () => {
  test('says when an older tab holds the library, then opens once that tab closes', async () => {
    const old = await openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore('documents', { keyPath: 'id' }).createIndex('by-folder', 'folderId')
        db.createObjectStore('folders', { keyPath: 'id' })
        db.createObjectStore('settings')
      }
    })
    let reportBlocked = (): void => {}
    const blocked = new Promise<void>((resolve) => (reportBlocked = resolve))
    const adapter = new IndexedDBAdapter({ onBlocked: () => reportBlocked() })
    const notes = adapter.getAllDocuments()

    await blocked
    old.close()
    expect(await notes).toEqual([])
  })

  test('finishes its own work before handing the library to a newer tab', async () => {
    const adapter: IndexedDBAdapter = new IndexedDBAdapter({
      onNewerVersion: async () => {
        await adapter.createDocument({ ...note, title: 'Last words', content: 'saved' })
        await adapter.close()
      }
    })
    await adapter.getAllDocuments()

    const newer = await openDB(DB_NAME, DB_VERSION + 1)
    expect(await newer.count('documents')).toBe(1)
    newer.close()
  })

  test('steps aside for a newer tab when nothing is listening', async () => {
    await new IndexedDBAdapter().getAllDocuments()

    const newer = await openDB(DB_NAME, DB_VERSION + 1)
    expect(newer.version).toBe(DB_VERSION + 1)
    newer.close()
  })
})
