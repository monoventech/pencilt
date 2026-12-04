import { countWords, ensureExtension, idToPath, pathToId, sanitizeFilename, stripExtension } from './path-utils'
import type { AppSettings, Document, Folder, NoteVersion, StorageAdapter } from './types'
import { DEFAULT_SETTINGS, MAX_VERSIONS } from './types'

// Tauri FS plugin types - dynamically imported at runtime
type TauriFs = typeof import('@tauri-apps/plugin-fs')

interface FileMetadata {
  isFavorite?: boolean
  emoji?: string
  tags?: string[]
  sortOrder?: number
}

type MetadataMap = Record<string, FileMetadata>

const SIDECAR_FILE = '.pencilt.json'
const SETTINGS_FILE = '.pencilt-settings.json'
const HISTORY_DIR = '.pencilt-history'
const HISTORY_INDEX = 'versions.json'
const MD_EXTENSIONS = ['.md', '.markdown', '.txt']

function isMarkdownFile(name: string): boolean {
  return MD_EXTENSIONS.some((ext) => name.toLowerCase().endsWith(ext))
}

function now(): string {
  return new Date().toISOString()
}

function joinPath(...parts: string[]): string {
  return parts.join('/').replace(/\/+/g, '/')
}

function newVersionId(savedAt: string): string {
  return `${savedAt.replace(/[:.]/g, '-')}-${Math.random().toString(36).slice(2, 6)}`
}

export class TauriFileSystemAdapter implements StorageAdapter {
  readonly rootPath: string
  private metadataCache: MetadataMap | null = null
  private fs: TauriFs | null = null

  constructor(rootPath: string) {
    this.rootPath = rootPath
  }

  private async getFs(): Promise<TauriFs> {
    if (!this.fs) {
      this.fs = await import('@tauri-apps/plugin-fs')
    }
    return this.fs
  }

  private fullPath(relativePath: string): string {
    return joinPath(this.rootPath, relativePath)
  }

  // --- Metadata sidecar ---

  private async loadMetadata(): Promise<MetadataMap> {
    if (this.metadataCache) return this.metadataCache
    const fs = await this.getFs()
    const path = joinPath(this.rootPath, SIDECAR_FILE)
    try {
      if (await fs.exists(path)) {
        const raw = await fs.readTextFile(path)
        this.metadataCache = JSON.parse(raw)
        return this.metadataCache!
      }
    } catch {
      // Corrupted or missing — use empty
    }
    this.metadataCache = {}
    return this.metadataCache
  }

  private async saveMetadata(meta: MetadataMap): Promise<void> {
    const fs = await this.getFs()
    this.metadataCache = meta
    await fs.writeTextFile(joinPath(this.rootPath, SIDECAR_FILE), JSON.stringify(meta, null, 2))
  }

  private async getMetaForPath(relativePath: string): Promise<FileMetadata> {
    const meta = await this.loadMetadata()
    return meta[relativePath] ?? {}
  }

  private async setMetaForPath(relativePath: string, updates: Partial<FileMetadata>): Promise<void> {
    const meta = await this.loadMetadata()
    meta[relativePath] = { ...(meta[relativePath] ?? {}), ...updates }
    await this.saveMetadata(meta)
  }

  private async removeMetaForPath(relativePath: string): Promise<void> {
    const meta = await this.loadMetadata()
    delete meta[relativePath]
    await this.saveMetadata(meta)
  }

  // --- Scanning ---

  private async scanDirectory(
    dirPath: string,
    relativeTo: string
  ): Promise<{ documents: Document[]; folders: Folder[] }> {
    const fs = await this.getFs()
    const documents: Document[] = []
    const folders: Folder[] = []

    let entries
    try {
      entries = await fs.readDir(dirPath)
    } catch (err) {
      console.error(`[tauri-fs] readDir("${dirPath}") failed:`, err)
      return { documents, folders }
    }

    for (const entry of entries) {
      // Skip hidden files and sidecar
      if (entry.name.startsWith('.')) continue

      const relativePath = relativeTo ? joinPath(relativeTo, entry.name) : entry.name

      if (entry.isDirectory) {
        const folderMeta = await this.getMetaForPath(relativePath + '/')
        folders.push({
          id: pathToId(relativePath + '/'),
          name: entry.name,
          parentId: relativeTo ? pathToId(relativeTo + '/') : null,
          createdAt: now(),
          updatedAt: now(),
          sortOrder: folderMeta.sortOrder ?? 0,
          emoji: folderMeta.emoji
        })

        // Recurse
        const sub = await this.scanDirectory(joinPath(dirPath, entry.name), relativePath)
        documents.push(...sub.documents)
        folders.push(...sub.folders)
      } else if (entry.isFile && isMarkdownFile(entry.name)) {
        const fullFilePath = joinPath(dirPath, entry.name)
        let content: string
        try {
          content = await fs.readTextFile(fullFilePath)
        } catch {
          // Skip unreadable files
          continue
        }

        const fileMeta = await this.getMetaForPath(relativePath)
        let fileInfo
        try {
          fileInfo = await fs.stat(fullFilePath)
        } catch {
          fileInfo = null
        }

        documents.push({
          id: pathToId(relativePath),
          title: stripExtension(entry.name),
          content,
          folderId: relativeTo ? pathToId(relativeTo + '/') : null,
          createdAt: fileInfo?.birthtime?.toISOString() ?? now(),
          updatedAt: fileInfo?.mtime?.toISOString() ?? now(),
          isFavorite: fileMeta.isFavorite ?? false,
          emoji: fileMeta.emoji,
          tags: fileMeta.tags ?? [],
          wordCount: countWords(content),
          sortOrder: fileMeta.sortOrder ?? 0,
          metadata: {}
        })
      }
    }

    return { documents, folders }
  }

  // --- StorageAdapter: Documents ---

  async getDocument(id: string): Promise<Document | null> {
    const fs = await this.getFs()
    const relativePath = idToPath(id)
    const fullFilePath = this.fullPath(relativePath)

    try {
      if (!(await fs.exists(fullFilePath))) return null
      const content = await fs.readTextFile(fullFilePath)
      const fileMeta = await this.getMetaForPath(relativePath)
      let fileInfo
      try {
        fileInfo = await fs.stat(fullFilePath)
      } catch {
        fileInfo = null
      }

      const name = relativePath.split('/').pop() ?? ''
      return {
        id,
        title: stripExtension(name),
        content,
        folderId: relativePath.includes('/')
          ? pathToId(relativePath.substring(0, relativePath.lastIndexOf('/')) + '/')
          : null,
        createdAt: fileInfo?.birthtime?.toISOString() ?? now(),
        updatedAt: fileInfo?.mtime?.toISOString() ?? now(),
        isFavorite: fileMeta.isFavorite ?? false,
        emoji: fileMeta.emoji,
        tags: fileMeta.tags ?? [],
        wordCount: countWords(content),
        sortOrder: fileMeta.sortOrder ?? 0,
        metadata: {}
      }
    } catch {
      return null
    }
  }

  async getAllDocuments(): Promise<Document[]> {
    const result = await this.scanDirectory(this.rootPath, '')
    return result.documents
  }

  async getDocumentsByFolder(folderId: string | null): Promise<Document[]> {
    const all = await this.getAllDocuments()
    return all.filter((d) => d.folderId === folderId)
  }

  async searchDocuments(query: string): Promise<Document[]> {
    const all = await this.getAllDocuments()
    const lower = query.toLowerCase()
    return all.filter((d) => d.title.toLowerCase().includes(lower) || d.content.toLowerCase().includes(lower))
  }

  async createDocument(doc: Omit<Document, 'id' | 'createdAt' | 'updatedAt' | 'wordCount'>): Promise<Document> {
    const fs = await this.getFs()

    // Determine parent directory
    let parentDir = ''
    if (doc.folderId) {
      parentDir = idToPath(doc.folderId)
    }

    // Build filename
    const filename = ensureExtension(sanitizeFilename(doc.title))

    // Ensure unique filename
    let relativePath = parentDir ? joinPath(parentDir, filename) : filename
    let fullFilePath = this.fullPath(relativePath)
    let counter = 1
    while (await fs.exists(fullFilePath)) {
      const base = sanitizeFilename(doc.title)
      const newFilename = ensureExtension(`${base} (${counter})`)
      relativePath = parentDir ? joinPath(parentDir, newFilename) : newFilename
      fullFilePath = this.fullPath(relativePath)
      counter++
    }

    await fs.writeTextFile(fullFilePath, doc.content)

    // Save metadata if any non-default values
    if (doc.isFavorite || doc.emoji || doc.tags?.length || doc.sortOrder) {
      await this.setMetaForPath(relativePath, {
        isFavorite: doc.isFavorite || undefined,
        emoji: doc.emoji,
        tags: doc.tags?.length ? doc.tags : undefined,
        sortOrder: doc.sortOrder || undefined
      })
    }

    const timestamp = now()
    return {
      id: pathToId(relativePath),
      title: doc.title,
      content: doc.content,
      folderId: doc.folderId,
      createdAt: timestamp,
      updatedAt: timestamp,
      isFavorite: doc.isFavorite,
      emoji: doc.emoji,
      tags: doc.tags,
      wordCount: countWords(doc.content),
      sortOrder: doc.sortOrder,
      metadata: doc.metadata
    }
  }

  async updateDocument(id: string, updates: Partial<Document>): Promise<Document> {
    const fs = await this.getFs()
    let relativePath = idToPath(id)
    const current = await this.getDocument(id)
    if (!current) throw new Error(`Document not found: ${id}`)

    // Handle title rename → file rename
    if (updates.title && updates.title !== current.title) {
      const dir = relativePath.includes('/') ? relativePath.substring(0, relativePath.lastIndexOf('/')) : ''
      const newFilename = ensureExtension(sanitizeFilename(updates.title))
      const newRelativePath = dir ? joinPath(dir, newFilename) : newFilename

      // Check for duplicate filename
      if (newRelativePath !== relativePath && (await fs.exists(this.fullPath(newRelativePath)))) {
        throw new Error(`A document named "${updates.title}" already exists in this folder`)
      }

      await fs.rename(this.fullPath(relativePath), this.fullPath(newRelativePath))

      // Migrate metadata key
      const meta = await this.loadMetadata()
      const movedMeta = meta[relativePath]
      if (movedMeta) {
        meta[newRelativePath] = movedMeta
        delete meta[relativePath]
        await this.saveMetadata(meta)
      }
      await this.moveHistory(relativePath, newRelativePath)

      relativePath = newRelativePath
    }

    // Handle content update
    if (updates.content !== undefined) {
      await fs.writeTextFile(this.fullPath(relativePath), updates.content)
    }

    // Handle folderId change → move file
    if (updates.folderId !== undefined && updates.folderId !== current.folderId) {
      const fileName = relativePath.split('/').pop()!
      const newDir = updates.folderId ? idToPath(updates.folderId) : ''
      const newRelativePath = newDir ? joinPath(newDir, fileName) : fileName

      if (newRelativePath !== relativePath) {
        await fs.rename(this.fullPath(relativePath), this.fullPath(newRelativePath))

        // Migrate metadata key
        const meta = await this.loadMetadata()
        const movedMeta = meta[relativePath]
        if (movedMeta) {
          meta[newRelativePath] = movedMeta
          delete meta[relativePath]
          await this.saveMetadata(meta)
        }
        await this.moveHistory(relativePath, newRelativePath)

        relativePath = newRelativePath
      }
    }

    // Handle metadata updates
    const metaUpdates: Partial<FileMetadata> = {}
    if (updates.isFavorite !== undefined) metaUpdates.isFavorite = updates.isFavorite
    if (updates.emoji !== undefined) metaUpdates.emoji = updates.emoji
    if (updates.tags !== undefined) metaUpdates.tags = updates.tags
    if (updates.sortOrder !== undefined) metaUpdates.sortOrder = updates.sortOrder

    if (Object.keys(metaUpdates).length > 0) {
      await this.setMetaForPath(relativePath, metaUpdates)
    }

    // Build the updated document
    const newId = pathToId(relativePath)
    const content = updates.content ?? current.content
    const name = relativePath.split('/').pop() ?? ''
    return {
      id: newId,
      title: updates.title ?? stripExtension(name),
      content,
      folderId: updates.folderId !== undefined ? updates.folderId : current.folderId,
      createdAt: current.createdAt,
      updatedAt: now(),
      isFavorite: updates.isFavorite ?? current.isFavorite,
      emoji: updates.emoji !== undefined ? updates.emoji : current.emoji,
      tags: updates.tags ?? current.tags,
      wordCount: countWords(content),
      sortOrder: updates.sortOrder ?? current.sortOrder,
      metadata: updates.metadata ?? current.metadata
    }
  }

  async deleteDocument(id: string): Promise<void> {
    const fs = await this.getFs()
    const relativePath = idToPath(id)
    await fs.remove(this.fullPath(relativePath))
    await this.removeMetaForPath(relativePath)
    await this.removeHistory(relativePath)
  }

  // --- StorageAdapter: Folders ---

  async getFolder(id: string): Promise<Folder | null> {
    const fs = await this.getFs()
    const relativePath = idToPath(id)
    const fullDirPath = this.fullPath(relativePath)

    try {
      if (!(await fs.exists(fullDirPath))) return null
      const info = await fs.stat(fullDirPath)
      if (!info.isDirectory) return null

      const folderMeta = await this.getMetaForPath(relativePath)
      const name = relativePath.replace(/\/$/, '').split('/').pop() ?? ''
      const parentPath = relativePath.replace(/\/$/, '')
      const parentDir = parentPath.includes('/') ? parentPath.substring(0, parentPath.lastIndexOf('/')) + '/' : null

      return {
        id,
        name,
        parentId: parentDir ? pathToId(parentDir) : null,
        createdAt: info.birthtime?.toISOString() ?? now(),
        updatedAt: info.mtime?.toISOString() ?? now(),
        sortOrder: folderMeta.sortOrder ?? 0,
        emoji: folderMeta.emoji
      }
    } catch {
      return null
    }
  }

  async getAllFolders(): Promise<Folder[]> {
    const result = await this.scanDirectory(this.rootPath, '')
    return result.folders
  }

  async createFolder(folder: Omit<Folder, 'id' | 'createdAt' | 'updatedAt'>): Promise<Folder> {
    const fs = await this.getFs()

    // Determine parent directory
    let parentDir = ''
    if (folder.parentId) {
      parentDir = idToPath(folder.parentId)
    }

    const dirName = sanitizeFilename(folder.name)
    let relativePath = parentDir ? joinPath(parentDir, dirName) : dirName
    let fullDirPath = this.fullPath(relativePath)

    // Ensure unique name
    let counter = 1
    while (await fs.exists(fullDirPath)) {
      const newDirName = `${sanitizeFilename(folder.name)} (${counter})`
      relativePath = parentDir ? joinPath(parentDir, newDirName) : newDirName
      fullDirPath = this.fullPath(relativePath)
      counter++
    }

    await fs.mkdir(fullDirPath)

    // Save metadata
    const folderKey = relativePath + '/'
    if (folder.sortOrder || folder.emoji) {
      await this.setMetaForPath(folderKey, {
        sortOrder: folder.sortOrder || undefined,
        emoji: folder.emoji
      })
    }

    const timestamp = now()
    return {
      id: pathToId(folderKey),
      name: folder.name,
      parentId: folder.parentId,
      createdAt: timestamp,
      updatedAt: timestamp,
      sortOrder: folder.sortOrder,
      emoji: folder.emoji
    }
  }

  async updateFolder(id: string, updates: Partial<Folder>): Promise<Folder> {
    const fs = await this.getFs()
    let relativePath = idToPath(id)
    const current = await this.getFolder(id)
    if (!current) throw new Error(`Folder not found: ${id}`)

    // Handle name rename → directory rename
    if (updates.name && updates.name !== current.name) {
      const withoutTrailingSlash = relativePath.replace(/\/$/, '')
      const parentDir = withoutTrailingSlash.includes('/')
        ? withoutTrailingSlash.substring(0, withoutTrailingSlash.lastIndexOf('/'))
        : ''
      const newDirName = sanitizeFilename(updates.name)
      const newRelativePath = (parentDir ? joinPath(parentDir, newDirName) : newDirName) + '/'

      // Check for duplicate folder name
      const newDirFullPath = this.fullPath(newRelativePath.replace(/\/$/, ''))
      if (newRelativePath !== relativePath && (await fs.exists(newDirFullPath))) {
        throw new Error(`A folder named "${updates.name}" already exists here`)
      }

      await fs.rename(this.fullPath(relativePath), this.fullPath(newRelativePath.replace(/\/$/, '')))

      // Migrate metadata keys for this folder and all children
      const meta = await this.loadMetadata()
      const newMeta: MetadataMap = {}
      for (const [key, value] of Object.entries(meta)) {
        if (key === relativePath || key.startsWith(relativePath)) {
          newMeta[key.replace(relativePath, newRelativePath)] = value
        } else {
          newMeta[key] = value
        }
      }
      await this.saveMetadata(newMeta)
      await this.moveHistory(relativePath, newRelativePath)

      relativePath = newRelativePath
    }

    // Handle parentId change → move directory
    if (updates.parentId !== undefined && updates.parentId !== current.parentId) {
      const dirName = relativePath.replace(/\/$/, '').split('/').pop()!
      const newParentDir = updates.parentId ? idToPath(updates.parentId) : ''
      const newRelativePath = (newParentDir ? joinPath(newParentDir, dirName) : dirName) + '/'

      if (newRelativePath !== relativePath) {
        await fs.rename(
          this.fullPath(relativePath.replace(/\/$/, '')),
          this.fullPath(newRelativePath.replace(/\/$/, ''))
        )

        // Migrate metadata keys
        const meta = await this.loadMetadata()
        const newMeta: MetadataMap = {}
        for (const [key, value] of Object.entries(meta)) {
          if (key === relativePath || key.startsWith(relativePath)) {
            newMeta[key.replace(relativePath, newRelativePath)] = value
          } else {
            newMeta[key] = value
          }
        }
        await this.saveMetadata(newMeta)
        await this.moveHistory(relativePath, newRelativePath)

        relativePath = newRelativePath
      }
    }

    // Handle metadata updates
    const metaUpdates: Partial<FileMetadata> = {}
    if (updates.sortOrder !== undefined) metaUpdates.sortOrder = updates.sortOrder
    if (updates.emoji !== undefined) metaUpdates.emoji = updates.emoji

    if (Object.keys(metaUpdates).length > 0) {
      await this.setMetaForPath(relativePath, metaUpdates)
    }

    const newId = pathToId(relativePath)
    const name = relativePath.replace(/\/$/, '').split('/').pop() ?? ''
    return {
      id: newId,
      name: updates.name ?? name,
      parentId: updates.parentId !== undefined ? updates.parentId : current.parentId,
      createdAt: current.createdAt,
      updatedAt: now(),
      sortOrder: updates.sortOrder ?? current.sortOrder,
      emoji: updates.emoji !== undefined ? updates.emoji : current.emoji
    }
  }

  async deleteFolder(id: string, deleteContents: boolean): Promise<void> {
    const fs = await this.getFs()
    const relativePath = idToPath(id)
    const fullDirPath = this.fullPath(relativePath.replace(/\/$/, ''))

    if (deleteContents) {
      await fs.remove(fullDirPath, { recursive: true })
      await this.removeHistory(relativePath)
    } else {
      // Move children to parent directory
      const dirName = relativePath.replace(/\/$/, '')
      const parentDir = dirName.includes('/') ? dirName.substring(0, dirName.lastIndexOf('/')) : ''
      const entries = await fs.readDir(fullDirPath)

      for (const entry of entries) {
        const oldPath = joinPath(fullDirPath, entry.name)
        const newPath = this.fullPath(parentDir ? joinPath(parentDir, entry.name) : entry.name)
        await fs.rename(oldPath, newPath)
        await this.moveHistory(joinPath(dirName, entry.name), parentDir ? joinPath(parentDir, entry.name) : entry.name)
      }

      await fs.remove(fullDirPath)
      await this.removeHistory(relativePath)
    }

    // Clean up metadata for folder and children
    const meta = await this.loadMetadata()
    const newMeta: MetadataMap = {}
    for (const [key, value] of Object.entries(meta)) {
      if (key !== relativePath && !key.startsWith(relativePath)) {
        newMeta[key] = value
      }
    }
    await this.saveMetadata(newMeta)
  }

  // --- StorageAdapter: Version history ---

  private historyPath(relativePath: string): string {
    return joinPath(this.rootPath, HISTORY_DIR, relativePath.replace(/\/$/, ''))
  }

  private async readVersions(dir: string): Promise<NoteVersion[]> {
    const fs = await this.getFs()
    try {
      return JSON.parse(await fs.readTextFile(joinPath(dir, HISTORY_INDEX))) as NoteVersion[]
    } catch {
      return []
    }
  }

  private async moveHistory(fromRelative: string, toRelative: string): Promise<void> {
    const fs = await this.getFs()
    const from = this.historyPath(fromRelative)
    if (!(await fs.exists(from))) return
    const to = this.historyPath(toRelative)
    await fs.mkdir(to.substring(0, to.lastIndexOf('/')), { recursive: true })
    await fs.rename(from, to)
  }

  private async removeHistory(relativePath: string): Promise<void> {
    const fs = await this.getFs()
    const dir = this.historyPath(relativePath)
    if (await fs.exists(dir)) await fs.remove(dir, { recursive: true })
  }

  async saveVersion(documentId: string, content: string): Promise<NoteVersion> {
    const fs = await this.getFs()
    const dir = this.historyPath(idToPath(documentId))
    await fs.mkdir(dir, { recursive: true })
    const savedAt = now()
    const version: NoteVersion = { id: newVersionId(savedAt), savedAt, wordCount: countWords(content) }
    await fs.writeTextFile(joinPath(dir, `${version.id}.md`), content)
    const versions = [version, ...(await this.readVersions(dir))]
    for (const stale of versions.slice(MAX_VERSIONS)) {
      await fs.remove(joinPath(dir, `${stale.id}.md`)).catch(() => {})
    }
    await fs.writeTextFile(joinPath(dir, HISTORY_INDEX), JSON.stringify(versions.slice(0, MAX_VERSIONS)))
    return version
  }

  async listVersions(documentId: string): Promise<NoteVersion[]> {
    return this.readVersions(this.historyPath(idToPath(documentId)))
  }

  async getVersionContent(documentId: string, versionId: string): Promise<string | null> {
    if (!/^[\w-]+$/.test(versionId)) return null
    const fs = await this.getFs()
    try {
      return await fs.readTextFile(joinPath(this.historyPath(idToPath(documentId)), `${versionId}.md`))
    } catch {
      return null
    }
  }

  // --- StorageAdapter: Settings ---

  async getSettings(): Promise<AppSettings> {
    const fs = await this.getFs()
    const path = joinPath(this.rootPath, SETTINGS_FILE)
    try {
      if (await fs.exists(path)) {
        const raw = await fs.readTextFile(path)
        return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
      }
    } catch {
      // Fall through to defaults
    }
    return { ...DEFAULT_SETTINGS }
  }

  async updateSettings(updates: Partial<AppSettings>): Promise<AppSettings> {
    const current = await this.getSettings()
    const merged = { ...current, ...updates }
    const fs = await this.getFs()
    await fs.writeTextFile(joinPath(this.rootPath, SETTINGS_FILE), JSON.stringify(merged, null, 2))
    return merged
  }

  // --- StorageAdapter: Bulk ---

  async exportAllDocuments(): Promise<{ documents: Document[]; folders: Folder[] }> {
    return this.scanDirectory(this.rootPath, '')
  }

  async importDocuments(data: { documents: Document[]; folders: Folder[] }): Promise<void> {
    // Create folders first
    for (const folder of data.folders) {
      try {
        await this.createFolder({
          name: folder.name,
          parentId: folder.parentId,
          sortOrder: folder.sortOrder,
          emoji: folder.emoji
        })
      } catch {
        // Folder may already exist
      }
    }

    // Then create documents
    for (const doc of data.documents) {
      try {
        await this.createDocument({
          title: doc.title,
          content: doc.content,
          folderId: doc.folderId,
          isFavorite: doc.isFavorite,
          emoji: doc.emoji,
          tags: doc.tags,
          sortOrder: doc.sortOrder,
          metadata: doc.metadata
        })
      } catch {
        // File may already exist
      }
    }
  }
}
