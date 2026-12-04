export interface Document {
  id: string
  title: string
  content: string
  folderId: string | null
  createdAt: string
  updatedAt: string
  isFavorite: boolean
  emoji?: string
  tags: string[]
  wordCount: number
  sortOrder: number
  metadata: Record<string, unknown>
}

export interface Folder {
  id: string
  name: string
  parentId: string | null
  createdAt: string
  updatedAt: string
  sortOrder: number
  emoji?: string
}

export interface AppSettings {
  theme: string
  customTheme: Record<string, unknown> | null

  paperTheme: 'editorial' | 'technical' | 'minimal' | 'manuscript'

  editorFontFamily: string
  editorFontSize: number

  previewFontFamily: string
  previewFontSize: number
  previewLineHeight: number
  previewLetterSpacing: number
  previewContentWidth: number
  previewFontWeight: 'normal' | 'medium'

  showLineNumbers: boolean
  wordWrap: boolean
  autosaveInterval: number
  defaultView: 'editor' | 'preview' | 'split'
  tabSize: number
  spellcheck: boolean

  showToolbar: boolean
  sidebarWidth: number
  previewSplitRatio: number

  pdfPageSize: 'a4' | 'letter'
  pdfMargin: number

  recentDocumentIds: string[]

  openTabIds: string[]
  activeTabId: string | null

  lastViewMode: 'editor' | 'preview' | 'split' | null
  lastSidebarOpen: boolean | null
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  customTheme: null,

  paperTheme: 'editorial',

  editorFontFamily: 'JetBrains Mono',
  editorFontSize: 14,

  previewFontFamily: 'Merriweather',
  previewFontSize: 16,
  previewLineHeight: 1.6,
  previewLetterSpacing: 0,
  previewContentWidth: 720,
  previewFontWeight: 'normal',

  showLineNumbers: false,
  wordWrap: true,
  autosaveInterval: 1000,
  defaultView: 'split',
  tabSize: 2,
  spellcheck: true,

  showToolbar: true,
  sidebarWidth: 260,
  previewSplitRatio: 0.5,

  pdfPageSize: 'a4',
  pdfMargin: 10,

  recentDocumentIds: [],

  openTabIds: [],
  activeTabId: null,

  lastViewMode: null,
  lastSidebarOpen: null
}

export interface NoteVersion {
  id: string
  savedAt: string
  wordCount: number
}

export const MAX_VERSIONS = 100

export interface StorageAdapter {
  getDocument(id: string): Promise<Document | null>
  getAllDocuments(): Promise<Document[]>
  getDocumentsByFolder(folderId: string | null): Promise<Document[]>
  searchDocuments(query: string): Promise<Document[]>
  createDocument(doc: Omit<Document, 'id' | 'createdAt' | 'updatedAt' | 'wordCount'>): Promise<Document>
  updateDocument(id: string, updates: Partial<Document>): Promise<Document>
  deleteDocument(id: string): Promise<void>

  getFolder(id: string): Promise<Folder | null>
  getAllFolders(): Promise<Folder[]>
  createFolder(folder: Omit<Folder, 'id' | 'createdAt' | 'updatedAt'>): Promise<Folder>
  updateFolder(id: string, updates: Partial<Folder>): Promise<Folder>
  deleteFolder(id: string, deleteContents: boolean): Promise<void>

  getSettings(): Promise<AppSettings>
  updateSettings(updates: Partial<AppSettings>): Promise<AppSettings>

  saveVersion(documentId: string, content: string): Promise<NoteVersion>
  listVersions(documentId: string): Promise<NoteVersion[]>
  getVersionContent(documentId: string, versionId: string): Promise<string | null>

  exportAllDocuments(): Promise<{ documents: Document[]; folders: Folder[] }>
  importDocuments(data: { documents: Document[]; folders: Folder[] }): Promise<void>
}
