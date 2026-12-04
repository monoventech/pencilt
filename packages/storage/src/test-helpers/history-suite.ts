import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test'
import { MAX_VERSIONS, type StorageAdapter } from '../types'
import type { MemoryFs } from './memory-fs'

const note = { folderId: null, isFavorite: false, tags: [], sortOrder: 0, metadata: {} }

function at(minute: number): void {
  setSystemTime(new Date(Date.UTC(2026, 10, 18, 9, minute)))
}

export function describeFileHistory(label: string, memory: MemoryFs, root: string, make: () => StorageAdapter): void {
  const historyFiles = () => memory.filesUnder(`${root}/.pencilt-history`)

  beforeEach(() => memory.reset(root))
  afterEach(() => setSystemTime())

  describe(label, () => {
    test('keeps versions newest first in a hidden folder the library ignores', async () => {
      const adapter = make()
      const doc = await adapter.createDocument({ ...note, title: 'Draft', content: 'now' })
      at(1)
      await adapter.saveVersion(doc.id, 'first draft')
      at(2)
      await adapter.saveVersion(doc.id, 'the second draft')

      const versions = await adapter.listVersions(doc.id)
      expect(versions.map((v) => v.wordCount)).toEqual([3, 2])
      expect(versions[0]?.savedAt).toBe('2026-11-18T09:02:00.000Z')
      expect(await adapter.getVersionContent(doc.id, versions[1]!.id)).toBe('first draft')
      expect((await adapter.getAllDocuments()).map((d) => d.title)).toEqual(['Draft'])
      expect(historyFiles().every((p) => p.startsWith(`${root}/.pencilt-history/Draft.md/`))).toBe(true)
    })

    test(`keeps only the newest ${MAX_VERSIONS} versions of a note`, async () => {
      const adapter = make()
      const doc = await adapter.createDocument({ ...note, title: 'Long', content: '' })
      for (let minute = 0; minute < MAX_VERSIONS + 2; minute++) {
        at(minute)
        await adapter.saveVersion(doc.id, `draft ${minute}`)
      }

      const versions = await adapter.listVersions(doc.id)
      expect(versions).toHaveLength(MAX_VERSIONS)
      expect(await adapter.getVersionContent(doc.id, versions.at(-1)!.id)).toBe('draft 2')
      expect(historyFiles()).toHaveLength(MAX_VERSIONS + 1)
    })

    test('a note with no history has no versions', async () => {
      const adapter = make()
      const doc = await adapter.createDocument({ ...note, title: 'Fresh', content: 'hi' })
      expect(await adapter.listVersions(doc.id)).toEqual([])
      expect(await adapter.getVersionContent(doc.id, 'missing')).toBeNull()
      expect(await adapter.getVersionContent(doc.id, '../Fresh')).toBeNull()
    })

    test('a renamed note keeps its history', async () => {
      const adapter = make()
      const doc = await adapter.createDocument({ ...note, title: 'Draft', content: 'now' })
      await adapter.saveVersion(doc.id, 'older words')
      const renamed = await adapter.updateDocument(doc.id, { title: 'Final' })

      expect(await adapter.listVersions(renamed.id)).toHaveLength(1)
      expect(await adapter.listVersions(doc.id)).toEqual([])
    })

    test('a note moved into a folder keeps its history', async () => {
      const adapter = make()
      const folder = await adapter.createFolder({ name: 'Work', parentId: null, sortOrder: 0 })
      const doc = await adapter.createDocument({ ...note, title: 'Memo', content: 'now' })
      await adapter.saveVersion(doc.id, 'memo draft')
      const moved = await adapter.updateDocument(doc.id, { folderId: folder.id })

      expect(await adapter.listVersions(moved.id)).toHaveLength(1)
    })

    test('notes in a renamed folder keep their history', async () => {
      const adapter = make()
      const folder = await adapter.createFolder({ name: 'Work', parentId: null, sortOrder: 0 })
      const doc = await adapter.createDocument({ ...note, folderId: folder.id, title: 'Memo', content: 'now' })
      await adapter.saveVersion(doc.id, 'memo draft')
      await adapter.updateFolder(folder.id, { name: 'Jobs' })

      const moved = (await adapter.getAllDocuments()).find((d) => d.title === 'Memo')!
      expect(await adapter.listVersions(moved.id)).toHaveLength(1)
    })

    test('deleting a note deletes its history', async () => {
      const adapter = make()
      const doc = await adapter.createDocument({ ...note, title: 'Gone', content: 'now' })
      await adapter.saveVersion(doc.id, 'old words')
      await adapter.deleteDocument(doc.id)

      expect(historyFiles()).toEqual([])
    })

    test('deleting a folder with its notes deletes their history', async () => {
      const adapter = make()
      const folder = await adapter.createFolder({ name: 'Work', parentId: null, sortOrder: 0 })
      const doc = await adapter.createDocument({ ...note, folderId: folder.id, title: 'Memo', content: 'now' })
      await adapter.saveVersion(doc.id, 'memo draft')
      await adapter.deleteFolder(folder.id, true)

      expect(historyFiles()).toEqual([])
    })

    test('removing a folder but keeping its notes keeps their history', async () => {
      const adapter = make()
      const folder = await adapter.createFolder({ name: 'Work', parentId: null, sortOrder: 0 })
      const doc = await adapter.createDocument({ ...note, folderId: folder.id, title: 'Memo', content: 'now' })
      await adapter.saveVersion(doc.id, 'memo draft')
      await adapter.deleteFolder(folder.id, false)

      const kept = (await adapter.getAllDocuments()).find((d) => d.title === 'Memo')!
      expect(kept.folderId).toBeNull()
      expect(await adapter.listVersions(kept.id)).toHaveLength(1)
    })
  })
}
