import { openDB, type IDBPDatabase } from 'idb'
import { v4 as uuidv4 } from 'uuid'
import { applyMigrations, DB_NAME, DB_VERSION, type PenciltDB, type VersionRecord } from './migrations'
import { countWords } from './path-utils'
import type { AppSettings, Document, Folder, NoteVersion, StorageAdapter } from './types'
import { DEFAULT_SETTINGS, MAX_VERSIONS } from './types'

function now(): string {
  return new Date().toISOString()
}

function newestFirst(versions: VersionRecord[]): VersionRecord[] {
  return [...versions].sort((a, b) => b.savedAt.localeCompare(a.savedAt))
}

function summary({ id, savedAt, wordCount }: VersionRecord): NoteVersion {
  return { id, savedAt, wordCount }
}

export interface IndexedDBEvents {
  onBlocked?: () => void
  onNewerVersion?: () => void
}

export class IndexedDBAdapter implements StorageAdapter {
  private dbPromise: Promise<IDBPDatabase<PenciltDB>>

  constructor(events: IndexedDBEvents = {}) {
    this.dbPromise = openDB<PenciltDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        applyMigrations(db, oldVersion)
      },
      blocked: () => events.onBlocked?.(),
      blocking: () => {
        if (events.onNewerVersion) events.onNewerVersion()
        else void this.close()
      }
    })
  }

  private async db(): Promise<IDBPDatabase<PenciltDB>> {
    return this.dbPromise
  }

  async close(): Promise<void> {
    ;(await this.dbPromise).close()
  }

  // Documents

  async getDocument(id: string): Promise<Document | null> {
    const db = await this.db()
    const doc = await db.get('documents', id)
    return doc ?? null
  }

  async getAllDocuments(): Promise<Document[]> {
    const db = await this.db()
    return db.getAll('documents')
  }

  async getDocumentsByFolder(folderId: string | null): Promise<Document[]> {
    const db = await this.db()
    return db.getAllFromIndex('documents', 'by-folder', folderId)
  }

  async searchDocuments(query: string): Promise<Document[]> {
    if (!query.trim()) return []
    const db = await this.db()
    const all = await db.getAll('documents')
    const lower = query.toLowerCase()
    return all.filter((doc) => doc.title.toLowerCase().includes(lower) || doc.content.toLowerCase().includes(lower))
  }

  async createDocument(doc: Omit<Document, 'id' | 'createdAt' | 'updatedAt' | 'wordCount'>): Promise<Document> {
    const db = await this.db()

    // Ensure unique title in the same folder
    const siblings = await db.getAllFromIndex('documents', 'by-folder', doc.folderId)
    let title = doc.title
    let counter = 1
    while (siblings.some((d) => d.title.toLowerCase() === title.toLowerCase())) {
      title = `${doc.title} (${counter})`
      counter++
    }

    const timestamp = now()
    const newDoc: Document = {
      ...doc,
      title,
      id: uuidv4(),
      createdAt: timestamp,
      updatedAt: timestamp,
      wordCount: countWords(doc.content)
    }
    await db.put('documents', newDoc)
    return newDoc
  }

  async updateDocument(id: string, updates: Partial<Document>): Promise<Document> {
    const db = await this.db()
    const existing = await db.get('documents', id)
    if (!existing) throw new Error(`Document not found: ${id}`)

    // Check for duplicate title in the same folder
    if (updates.title && updates.title !== existing.title) {
      const folderId = updates.folderId !== undefined ? updates.folderId : existing.folderId
      const siblings = await db.getAllFromIndex('documents', 'by-folder', folderId)
      const duplicate = siblings.find((d) => d.id !== id && d.title.toLowerCase() === updates.title!.toLowerCase())
      if (duplicate) {
        throw new Error(`A document named "${updates.title}" already exists in this folder`)
      }
    }

    const updated: Document = {
      ...existing,
      ...updates,
      id,
      updatedAt: now(),
      wordCount: updates.content !== undefined ? countWords(updates.content) : existing.wordCount
    }
    await db.put('documents', updated)
    return updated
  }

  async deleteDocument(id: string): Promise<void> {
    const db = await this.db()
    await db.delete('documents', id)
    await this.deleteVersionsOf([id])
  }

  // Folders

  async getFolder(id: string): Promise<Folder | null> {
    const db = await this.db()
    const folder = await db.get('folders', id)
    return folder ?? null
  }

  async getAllFolders(): Promise<Folder[]> {
    const db = await this.db()
    return db.getAll('folders')
  }

  async createFolder(folder: Omit<Folder, 'id' | 'createdAt' | 'updatedAt'>): Promise<Folder> {
    const db = await this.db()

    // Ensure unique name under the same parent
    const allFolders = await db.getAll('folders')
    const siblings = allFolders.filter((f) => f.parentId === folder.parentId)
    let name = folder.name
    let counter = 1
    while (siblings.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
      name = `${folder.name} (${counter})`
      counter++
    }

    const timestamp = now()
    const newFolder: Folder = {
      ...folder,
      name,
      id: uuidv4(),
      createdAt: timestamp,
      updatedAt: timestamp
    }
    await db.put('folders', newFolder)
    return newFolder
  }

  async updateFolder(id: string, updates: Partial<Folder>): Promise<Folder> {
    const db = await this.db()
    const existing = await db.get('folders', id)
    if (!existing) throw new Error(`Folder not found: ${id}`)

    // Check for duplicate name with the same parent
    if (updates.name && updates.name !== existing.name) {
      const parentId = updates.parentId !== undefined ? updates.parentId : existing.parentId
      const allFolders = await db.getAll('folders')
      const duplicate = allFolders.find(
        (f) => f.id !== id && f.parentId === parentId && f.name.toLowerCase() === updates.name!.toLowerCase()
      )
      if (duplicate) {
        throw new Error(`A folder named "${updates.name}" already exists here`)
      }
    }

    const updated: Folder = {
      ...existing,
      ...updates,
      id,
      updatedAt: now()
    }
    await db.put('folders', updated)
    return updated
  }

  async deleteFolder(id: string, deleteContents: boolean): Promise<void> {
    const db = await this.db()
    if (deleteContents) {
      const docs = await this.getDocumentsByFolder(id)
      const tx = db.transaction('documents', 'readwrite')
      for (const doc of docs) {
        await tx.store.delete(doc.id)
      }
      await tx.done
      await this.deleteVersionsOf(docs.map((doc) => doc.id))
    } else {
      const docs = await this.getDocumentsByFolder(id)
      const tx = db.transaction('documents', 'readwrite')
      for (const doc of docs) {
        await tx.store.put({ ...doc, folderId: null, updatedAt: now() })
      }
      await tx.done
    }
    await db.delete('folders', id)
  }

  // Version history

  async saveVersion(documentId: string, content: string): Promise<NoteVersion> {
    const db = await this.db()
    const version: VersionRecord = { id: uuidv4(), documentId, savedAt: now(), wordCount: countWords(content), content }
    const tx = db.transaction('versions', 'readwrite')
    await tx.store.add(version)
    const all = await tx.store.index('by-document').getAll(documentId)
    for (const stale of newestFirst(all).slice(MAX_VERSIONS)) await tx.store.delete(stale.id)
    await tx.done
    return summary(version)
  }

  async listVersions(documentId: string): Promise<NoteVersion[]> {
    const db = await this.db()
    return newestFirst(await db.getAllFromIndex('versions', 'by-document', documentId)).map(summary)
  }

  async getVersionContent(documentId: string, versionId: string): Promise<string | null> {
    const db = await this.db()
    const version = await db.get('versions', versionId)
    return version?.documentId === documentId ? version.content : null
  }

  private async deleteVersionsOf(documentIds: string[]): Promise<void> {
    if (documentIds.length === 0) return
    const db = await this.db()
    const tx = db.transaction('versions', 'readwrite')
    for (const documentId of documentIds) {
      for (const key of await tx.store.index('by-document').getAllKeys(documentId)) await tx.store.delete(key)
    }
    await tx.done
  }

  // Settings

  async getSettings(): Promise<AppSettings> {
    const db = await this.db()
    const stored = await db.get('settings', 'app')
    if (!stored) return { ...DEFAULT_SETTINGS }
    return { ...DEFAULT_SETTINGS, ...(stored as Partial<AppSettings>) }
  }

  async updateSettings(updates: Partial<AppSettings>): Promise<AppSettings> {
    const db = await this.db()
    const current = await this.getSettings()
    const merged = { ...current, ...updates }
    await db.put('settings', merged, 'app')
    return merged
  }

  // Bulk operations

  async exportAllDocuments(): Promise<{ documents: Document[]; folders: Folder[] }> {
    const [documents, folders] = await Promise.all([this.getAllDocuments(), this.getAllFolders()])
    return { documents, folders }
  }

  async importDocuments(data: { documents: Document[]; folders: Folder[] }): Promise<void> {
    const db = await this.db()

    const folderTx = db.transaction('folders', 'readwrite')
    for (const folder of data.folders) {
      await folderTx.store.put(folder)
    }
    await folderTx.done

    const docTx = db.transaction('documents', 'readwrite')
    for (const doc of data.documents) {
      await docTx.store.put(doc)
    }
    await docTx.done
  }
}
