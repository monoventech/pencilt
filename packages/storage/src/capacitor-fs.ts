import { countWords, ensureExtension, idToPath, pathToId, sanitizeFilename, stripExtension } from './path-utils'
import type { AppSettings, Document, Folder, NoteVersion, StorageAdapter } from './types'
import { DEFAULT_SETTINGS, MAX_VERSIONS } from './types'

// Capacitor Filesystem plugin types - dynamically imported at runtime
type CapFs = typeof import('@capacitor/filesystem')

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

export class CapacitorFileSystemAdapter implements StorageAdapter {
  readonly rootPath: string
  private metadataCache: MetadataMap | null = null
  private capFs: CapFs | null = null
  private initialized = false

  constructor(rootPath: string) {
    this.rootPath = rootPath
  }

  private async getCapFs(): Promise<CapFs> {
    if (!this.capFs) {
      this.capFs = await import('@capacitor/filesystem')
    }
    return this.capFs
  }

  async init(): Promise<void> {
    if (this.initialized) return
    const { Filesystem, Directory } = await this.getCapFs()
    try {
      await Filesystem.mkdir({
        path: this.rootPath,
        directory: Directory.Documents,
        recursive: true
      })
    } catch (err: unknown) {
      // Ignore "already exists" errors
      const msg = err instanceof Error ? err.message : String(err)
      if (!msg.toLowerCase().includes('exist')) {
        throw err
      }
    }
    this.initialized = true
  }

  private fullPath(relativePath: string): string {
    return joinPath(this.rootPath, relativePath)
  }

  // --- exists() helper (Capacitor has no exists(); use stat()) ---

  private async fileExists(path: string): Promise<boolean> {
    const { Filesystem, Directory } = await this.getCapFs()
    try {
      await Filesystem.stat({ path, directory: Directory.Documents })
      return true
    } catch {
      return false
    }
  }

  // --- rename() helper (Capacitor has no rename(); copy + delete) ---

  private async renameFile(oldPath: string, newPath: string): Promise<void> {
    const { Filesystem, Directory } = await this.getCapFs()
    const result = await Filesystem.readFile({
      path: oldPath,
      directory: Directory.Documents,
      encoding: (await this.getCapFs()).Encoding.UTF8
    })
    await Filesystem.writeFile({
      path: newPath,
      data: result.data as string,
      directory: Directory.Documents,
      encoding: (await this.getCapFs()).Encoding.UTF8,
      recursive: true
    })
    await Filesystem.deleteFile({ path: oldPath, directory: Directory.Documents })
  }

  private async renameDirectory(oldPath: string, newPath: string): Promise<void> {
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    // Recursively copy then delete
    await Filesystem.mkdir({ path: newPath, directory: Directory.Documents, recursive: true })
    const { files } = await Filesystem.readdir({ path: oldPath, directory: Directory.Documents })
    for (const entry of files) {
      const srcEntry = joinPath(oldPath, entry.name)
      const dstEntry = joinPath(newPath, entry.name)
      if (entry.type === 'directory') {
        await this.renameDirectory(srcEntry, dstEntry)
      } else {
        const result = await Filesystem.readFile({
          path: srcEntry,
          directory: Directory.Documents,
          encoding: Encoding.UTF8
        })
        await Filesystem.writeFile({
          path: dstEntry,
          data: result.data as string,
          directory: Directory.Documents,
          encoding: Encoding.UTF8,
          recursive: true
        })
        await Filesystem.deleteFile({ path: srcEntry, directory: Directory.Documents })
      }
    }
    await Filesystem.rmdir({ path: oldPath, directory: Directory.Documents, recursive: true })
  }

  // --- Metadata sidecar ---

  private async loadMetadata(): Promise<MetadataMap> {
    if (this.metadataCache) return this.metadataCache
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    const path = joinPath(this.rootPath, SIDECAR_FILE)
    try {
      if (await this.fileExists(path)) {
        const result = await Filesystem.readFile({
          path,
          directory: Directory.Documents,
          encoding: Encoding.UTF8
        })
        this.metadataCache = JSON.parse(result.data as string)
        return this.metadataCache!
      }
    } catch {
      // Corrupted or missing — use empty
    }
    this.metadataCache = {}
    return this.metadataCache
  }

  private async saveMetadata(meta: MetadataMap): Promise<void> {
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    this.metadataCache = meta
    await Filesystem.writeFile({
      path: joinPath(this.rootPath, SIDECAR_FILE),
      data: JSON.stringify(meta, null, 2),
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true
    })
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
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    const documents: Document[] = []
    const folders: Folder[] = []

    let files: { name: string; type: string }[]
    try {
      const result = await Filesystem.readdir({ path: dirPath, directory: Directory.Documents })
      files = result.files
    } catch (err) {
      console.error(`[capacitor-fs] readdir("${dirPath}") failed:`, err)
      return { documents, folders }
    }

    for (const entry of files) {
      // Skip hidden files and sidecar
      if (entry.name.startsWith('.')) continue

      const relativePath = relativeTo ? joinPath(relativeTo, entry.name) : entry.name

      if (entry.type === 'directory') {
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
      } else if (entry.type === 'file' && isMarkdownFile(entry.name)) {
        const fullFilePath = joinPath(dirPath, entry.name)
        let content: string
        try {
          const result = await Filesystem.readFile({
            path: fullFilePath,
            directory: Directory.Documents,
            encoding: Encoding.UTF8
          })
          content = result.data as string
        } catch {
          // Skip unreadable files
          continue
        }

        const fileMeta = await this.getMetaForPath(relativePath)
        let fileInfo: { ctime?: number; mtime?: number } | null
        try {
          fileInfo = await Filesystem.stat({ path: fullFilePath, directory: Directory.Documents })
        } catch {
          fileInfo = null
        }

        documents.push({
          id: pathToId(relativePath),
          title: stripExtension(entry.name),
          content,
          folderId: relativeTo ? pathToId(relativeTo + '/') : null,
          createdAt: fileInfo?.ctime ? new Date(fileInfo.ctime).toISOString() : now(),
          updatedAt: fileInfo?.mtime ? new Date(fileInfo.mtime).toISOString() : now(),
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
    await this.init()
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    const relativePath = idToPath(id)
    const fullFilePath = this.fullPath(relativePath)

    try {
      if (!(await this.fileExists(fullFilePath))) return null
      const result = await Filesystem.readFile({
        path: fullFilePath,
        directory: Directory.Documents,
        encoding: Encoding.UTF8
      })
      const content = result.data as string
      const fileMeta = await this.getMetaForPath(relativePath)
      let fileInfo: { ctime?: number; mtime?: number } | null = null
      try {
        fileInfo = await Filesystem.stat({ path: fullFilePath, directory: Directory.Documents })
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
        createdAt: fileInfo?.ctime ? new Date(fileInfo.ctime).toISOString() : now(),
        updatedAt: fileInfo?.mtime ? new Date(fileInfo.mtime).toISOString() : now(),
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
    await this.init()
    const result = await this.scanDirectory(this.rootPath, '')
    return result.documents
  }

  async getDocumentsByFolder(folderId: string | null): Promise<Document[]> {
    await this.init()
    const all = await this.getAllDocuments()
    return all.filter((d) => d.folderId === folderId)
  }

  async searchDocuments(query: string): Promise<Document[]> {
    await this.init()
    const all = await this.getAllDocuments()
    const lower = query.toLowerCase()
    return all.filter((d) => d.title.toLowerCase().includes(lower) || d.content.toLowerCase().includes(lower))
  }

  async createDocument(doc: Omit<Document, 'id' | 'createdAt' | 'updatedAt' | 'wordCount'>): Promise<Document> {
    await this.init()
    const { Filesystem, Directory, Encoding } = await this.getCapFs()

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
    while (await this.fileExists(fullFilePath)) {
      const base = sanitizeFilename(doc.title)
      const newFilename = ensureExtension(`${base} (${counter})`)
      relativePath = parentDir ? joinPath(parentDir, newFilename) : newFilename
      fullFilePath = this.fullPath(relativePath)
      counter++
    }

    await Filesystem.writeFile({
      path: fullFilePath,
      data: doc.content,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true
    })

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
    await this.init()
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    let relativePath = idToPath(id)
    const current = await this.getDocument(id)
    if (!current) throw new Error(`Document not found: ${id}`)

    // Handle title rename → file rename
    if (updates.title && updates.title !== current.title) {
      const dir = relativePath.includes('/') ? relativePath.substring(0, relativePath.lastIndexOf('/')) : ''
      const newFilename = ensureExtension(sanitizeFilename(updates.title))
      const newRelativePath = dir ? joinPath(dir, newFilename) : newFilename

      // Check for duplicate filename
      if (newRelativePath !== relativePath && (await this.fileExists(this.fullPath(newRelativePath)))) {
        throw new Error(`A document named "${updates.title}" already exists in this folder`)
      }

      await this.renameFile(this.fullPath(relativePath), this.fullPath(newRelativePath))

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
      await Filesystem.writeFile({
        path: this.fullPath(relativePath),
        data: updates.content,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
        recursive: true
      })
    }

    // Handle folderId change → move file
    if (updates.folderId !== undefined && updates.folderId !== current.folderId) {
      const fileName = relativePath.split('/').pop()!
      const newDir = updates.folderId ? idToPath(updates.folderId) : ''
      const newRelativePath = newDir ? joinPath(newDir, fileName) : fileName

      if (newRelativePath !== relativePath) {
        await this.renameFile(this.fullPath(relativePath), this.fullPath(newRelativePath))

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
    await this.init()
    const { Filesystem, Directory } = await this.getCapFs()
    const relativePath = idToPath(id)
    await Filesystem.deleteFile({ path: this.fullPath(relativePath), directory: Directory.Documents })
    await this.removeMetaForPath(relativePath)
    await this.removeHistory(relativePath)
  }

  // --- StorageAdapter: Folders ---

  async getFolder(id: string): Promise<Folder | null> {
    await this.init()
    const { Filesystem, Directory } = await this.getCapFs()
    const relativePath = idToPath(id)
    const fullDirPath = this.fullPath(relativePath)

    try {
      if (!(await this.fileExists(fullDirPath))) return null
      const info = await Filesystem.stat({ path: fullDirPath, directory: Directory.Documents })
      if (info.type !== 'directory') return null

      const folderMeta = await this.getMetaForPath(relativePath)
      const name = relativePath.replace(/\/$/, '').split('/').pop() ?? ''
      const parentPath = relativePath.replace(/\/$/, '')
      const parentDir = parentPath.includes('/') ? parentPath.substring(0, parentPath.lastIndexOf('/')) + '/' : null

      return {
        id,
        name,
        parentId: parentDir ? pathToId(parentDir) : null,
        createdAt: info.ctime ? new Date(info.ctime).toISOString() : now(),
        updatedAt: info.mtime ? new Date(info.mtime).toISOString() : now(),
        sortOrder: folderMeta.sortOrder ?? 0,
        emoji: folderMeta.emoji
      }
    } catch {
      return null
    }
  }

  async getAllFolders(): Promise<Folder[]> {
    await this.init()
    const result = await this.scanDirectory(this.rootPath, '')
    return result.folders
  }

  async createFolder(folder: Omit<Folder, 'id' | 'createdAt' | 'updatedAt'>): Promise<Folder> {
    await this.init()
    const { Filesystem, Directory } = await this.getCapFs()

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
    while (await this.fileExists(fullDirPath)) {
      const newDirName = `${sanitizeFilename(folder.name)} (${counter})`
      relativePath = parentDir ? joinPath(parentDir, newDirName) : newDirName
      fullDirPath = this.fullPath(relativePath)
      counter++
    }

    await Filesystem.mkdir({ path: fullDirPath, directory: Directory.Documents, recursive: true })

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
    await this.init()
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
      if (newRelativePath !== relativePath && (await this.fileExists(newDirFullPath))) {
        throw new Error(`A folder named "${updates.name}" already exists here`)
      }

      await this.renameDirectory(
        this.fullPath(relativePath.replace(/\/$/, '')),
        this.fullPath(newRelativePath.replace(/\/$/, ''))
      )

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
        await this.renameDirectory(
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
    await this.init()
    const { Filesystem, Directory } = await this.getCapFs()
    const relativePath = idToPath(id)
    const fullDirPath = this.fullPath(relativePath.replace(/\/$/, ''))

    if (deleteContents) {
      await Filesystem.rmdir({ path: fullDirPath, directory: Directory.Documents, recursive: true })
      await this.removeHistory(relativePath)
    } else {
      // Move children to parent directory
      const dirName = relativePath.replace(/\/$/, '')
      const parentDir = dirName.includes('/') ? dirName.substring(0, dirName.lastIndexOf('/')) : ''
      const { files } = await Filesystem.readdir({ path: fullDirPath, directory: Directory.Documents })

      for (const entry of files) {
        const oldEntryPath = joinPath(fullDirPath, entry.name)
        const newEntryPath = this.fullPath(parentDir ? joinPath(parentDir, entry.name) : entry.name)
        if (entry.type === 'directory') {
          await this.renameDirectory(oldEntryPath, newEntryPath)
        } else {
          await this.renameFile(oldEntryPath, newEntryPath)
        }
        await this.moveHistory(joinPath(dirName, entry.name), parentDir ? joinPath(parentDir, entry.name) : entry.name)
      }

      await Filesystem.rmdir({ path: fullDirPath, directory: Directory.Documents, recursive: false })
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
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    try {
      const result = await Filesystem.readFile({
        path: joinPath(dir, HISTORY_INDEX),
        directory: Directory.Documents,
        encoding: Encoding.UTF8
      })
      return JSON.parse(result.data as string) as NoteVersion[]
    } catch {
      return []
    }
  }

  private async moveHistory(fromRelative: string, toRelative: string): Promise<void> {
    const from = this.historyPath(fromRelative)
    if (await this.fileExists(from)) await this.renameDirectory(from, this.historyPath(toRelative))
  }

  private async removeHistory(relativePath: string): Promise<void> {
    const { Filesystem, Directory } = await this.getCapFs()
    const dir = this.historyPath(relativePath)
    if (await this.fileExists(dir))
      await Filesystem.rmdir({ path: dir, directory: Directory.Documents, recursive: true })
  }

  async saveVersion(documentId: string, content: string): Promise<NoteVersion> {
    await this.init()
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    const dir = this.historyPath(idToPath(documentId))
    const savedAt = now()
    const version: NoteVersion = { id: newVersionId(savedAt), savedAt, wordCount: countWords(content) }
    await Filesystem.writeFile({
      path: joinPath(dir, `${version.id}.md`),
      data: content,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true
    })
    const versions = [version, ...(await this.readVersions(dir))]
    for (const stale of versions.slice(MAX_VERSIONS)) {
      await Filesystem.deleteFile({ path: joinPath(dir, `${stale.id}.md`), directory: Directory.Documents }).catch(
        () => {}
      )
    }
    await Filesystem.writeFile({
      path: joinPath(dir, HISTORY_INDEX),
      data: JSON.stringify(versions.slice(0, MAX_VERSIONS)),
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true
    })
    return version
  }

  async listVersions(documentId: string): Promise<NoteVersion[]> {
    return this.readVersions(this.historyPath(idToPath(documentId)))
  }

  async getVersionContent(documentId: string, versionId: string): Promise<string | null> {
    if (!/^[\w-]+$/.test(versionId)) return null
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    try {
      const result = await Filesystem.readFile({
        path: joinPath(this.historyPath(idToPath(documentId)), `${versionId}.md`),
        directory: Directory.Documents,
        encoding: Encoding.UTF8
      })
      return result.data as string
    } catch {
      return null
    }
  }

  // --- StorageAdapter: Settings ---

  async getSettings(): Promise<AppSettings> {
    await this.init()
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    const path = joinPath(this.rootPath, SETTINGS_FILE)
    try {
      if (await this.fileExists(path)) {
        const result = await Filesystem.readFile({
          path,
          directory: Directory.Documents,
          encoding: Encoding.UTF8
        })
        return { ...DEFAULT_SETTINGS, ...JSON.parse(result.data as string) }
      }
    } catch {
      // Fall through to defaults
    }
    return { ...DEFAULT_SETTINGS }
  }

  async updateSettings(updates: Partial<AppSettings>): Promise<AppSettings> {
    await this.init()
    const { Filesystem, Directory, Encoding } = await this.getCapFs()
    const current = await this.getSettings()
    const merged = { ...current, ...updates }
    await Filesystem.writeFile({
      path: joinPath(this.rootPath, SETTINGS_FILE),
      data: JSON.stringify(merged, null, 2),
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true
    })
    return merged
  }

  // --- StorageAdapter: Bulk ---

  async exportAllDocuments(): Promise<{ documents: Document[]; folders: Folder[] }> {
    await this.init()
    return this.scanDirectory(this.rootPath, '')
  }

  async importDocuments(data: { documents: Document[]; folders: Folder[] }): Promise<void> {
    await this.init()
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
