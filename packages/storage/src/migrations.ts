import type { IDBPDatabase } from 'idb'

export interface VersionRecord {
  id: string
  documentId: string
  savedAt: string
  wordCount: number
  content: string
}

export interface PenciltDB {
  documents: {
    key: string
    value: import('./types').Document
    indexes: {
      'by-folder': string | null
      'by-updated': string
      'by-title': string
      'by-tags': string
    }
  }
  folders: {
    key: string
    value: import('./types').Folder
    indexes: {
      'by-parent': string | null
      'by-sort': number
    }
  }
  settings: {
    key: string
    value: unknown
  }
  versions: {
    key: string
    value: VersionRecord
    indexes: {
      'by-document': string
    }
  }
}

export function applyMigrations(db: IDBPDatabase<PenciltDB>, oldVersion: number): void {
  if (oldVersion < 1) {
    const docStore = db.createObjectStore('documents', { keyPath: 'id' })
    docStore.createIndex('by-folder', 'folderId')
    docStore.createIndex('by-updated', 'updatedAt')
    docStore.createIndex('by-title', 'title')
    docStore.createIndex('by-tags', 'tags', { multiEntry: true })

    const folderStore = db.createObjectStore('folders', { keyPath: 'id' })
    folderStore.createIndex('by-parent', 'parentId')
    folderStore.createIndex('by-sort', 'sortOrder')

    db.createObjectStore('settings')
  }
  if (oldVersion < 2) {
    db.createObjectStore('versions', { keyPath: 'id' }).createIndex('by-document', 'documentId')
  }
}

export const DB_VERSION = 2
export const DB_NAME = 'pencilt'
