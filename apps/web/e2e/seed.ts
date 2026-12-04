export interface SeedFolder {
  id: string
  name: string
  parentId: string | null
}

export interface SeedNote {
  id: string
  title: string
  folderId: string | null
  daysAgo: number
  content: string
}

export const ON_WRITING_SLOWLY = `# On writing slowly

Most of what I write starts as a mess in a plain file. That is the point. A **plain file** asks nothing of you: no blocks, no databases, just words and a few marks.

The marks are the whole trick. Two asterisks make a word lean in; a hash makes a line stand up. Nothing is hidden, so nothing can break, and every note is a \`.md\` file in your own folder.

## Three rules I keep

- Write the ugly draft first, in one sitting.
- Read it *out loud* the next morning.
- [x] Cut the first paragraph.
- [ ] Find a better title.

> The page is patient. It will wait while you think.

Tomorrow: the bit about [walking](https://pencilt.com), and why the best sentences arrive on foot.

## Drafts this month

| Draft | Words | State |
| --- | ---: | --- |
| On writing slowly | 418 | Revising |
| Notes from a long walk | 1,240 | First pass |
| Tide tables and other clocks | 860 | Resting |
`

export const SEED_FOLDERS: SeedFolder[] = [
  { id: 'folder-field', name: 'Field notes', parentId: null },
  { id: 'folder-essays', name: 'Essays', parentId: null },
  { id: 'folder-work', name: 'Work', parentId: null }
]

export const SEED_NOTES: SeedNote[] = [
  { id: 'note-slowly', title: 'On writing slowly', folderId: 'folder-field', daysAgo: 0, content: ON_WRITING_SLOWLY },
  {
    id: 'note-tides',
    title: 'Tide tables and other clocks',
    folderId: 'folder-field',
    daysAgo: 1,
    content:
      '# Tide tables and other clocks\n\nThe harbour keeps its own time, two highs a day.\n\n> Two highs a day, give or take.\n'
  },
  {
    id: 'note-walk',
    title: 'Notes from a long walk',
    folderId: 'folder-field',
    daysAgo: 16,
    content: '# Notes from a long walk\n\nSix miles along the river, mostly mud and herons.\n'
  },
  {
    id: 'note-reading',
    title: 'Reading log, October',
    folderId: 'folder-field',
    daysAgo: 18,
    content:
      '# Reading log, October\n\nFour books, one abandoned at page ninety.\n\n1. The Rings of Saturn\n2. Pilgrim at Tinker Creek\n'
  },
  {
    id: 'note-verbs',
    title: 'A list of good verbs',
    folderId: 'folder-field',
    daysAgo: 21,
    content: '# A list of good verbs\n\nHold, carry, mend, keep, notice.\n'
  },
  {
    id: 'note-essay',
    title: 'The case for slow tools',
    folderId: 'folder-essays',
    daysAgo: 30,
    content: '# The case for slow tools\n\nA tool that waits for you is a kind of courtesy.\n'
  },
  {
    id: 'note-zine',
    title: 'Zine export checklist',
    folderId: 'folder-work',
    daysAgo: 3,
    content: '# Zine export checklist\n\n- [ ] Export as PDF on A5\n- [ ] Check the margins\n'
  },
  {
    id: 'note-inbox',
    title: 'Loose ends',
    folderId: null,
    daysAgo: 5,
    content: 'Buy ink. Call about the shelf.\n'
  }
]

export function seedLibrary(input: { folders: SeedFolder[]; notes: SeedNote[] }): Promise<void> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('pencilt')
    open.onupgradeneeded = () => {
      const db = open.result
      const docs = db.createObjectStore('documents', { keyPath: 'id' })
      docs.createIndex('by-folder', 'folderId')
      docs.createIndex('by-updated', 'updatedAt')
      docs.createIndex('by-title', 'title')
      docs.createIndex('by-tags', 'tags', { multiEntry: true })
      const folders = db.createObjectStore('folders', { keyPath: 'id' })
      folders.createIndex('by-parent', 'parentId')
      folders.createIndex('by-sort', 'sortOrder')
      db.createObjectStore('settings')
    }
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction(['documents', 'folders'], 'readwrite')
      const now = Date.now()
      for (const folder of input.folders) {
        const stamp = new Date(now).toISOString()
        tx.objectStore('folders').put({ ...folder, createdAt: stamp, updatedAt: stamp, sortOrder: 0 })
      }
      for (const note of input.notes) {
        const stamp = new Date(now - note.daysAgo * 86_400_000 - 60_000).toISOString()
        tx.objectStore('documents').put({
          id: note.id,
          title: note.title,
          content: note.content,
          folderId: note.folderId,
          createdAt: stamp,
          updatedAt: stamp,
          isFavorite: false,
          tags: [],
          wordCount: note.content.split(/\s+/).filter(Boolean).length,
          sortOrder: 0,
          metadata: {}
        })
      }
      tx.oncomplete = () => {
        db.close()
        resolve()
      }
      tx.onerror = () => reject(tx.error)
    }
  })
}
