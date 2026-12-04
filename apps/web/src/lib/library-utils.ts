import type { Folder } from '@pencilt/storage'

export interface FolderRow {
  folder: Folder
  depth: number
}

export function nowIso(): string {
  return new Date().toISOString()
}

export function buildFolderTree(folders: Folder[]): FolderRow[] {
  const rows: FolderRow[] = []
  const children = (parentId: string | null) =>
    folders
      .filter((f) => (f.parentId ?? null) === parentId)
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  const visit = (parentId: string | null, depth: number) => {
    for (const folder of children(parentId)) {
      rows.push({ folder, depth })
      visit(folder.id, depth + 1)
    }
  }
  visit(null, 0)
  const listed = new Set(rows.map((r) => r.folder.id))
  for (const folder of folders) if (!listed.has(folder.id)) rows.push({ folder, depth: 0 })
  return rows
}

export function uniqueName(base: string, taken: Iterable<string>): string {
  const lower = new Set([...taken].map((t) => t.toLowerCase()))
  if (!lower.has(base.toLowerCase())) return base
  for (let i = 2; ; i++) {
    const candidate = `${base} ${i}`
    if (!lower.has(candidate.toLowerCase())) return candidate
  }
}

export function cleanName(name: string): string {
  return name.trim().replace(/[/\\:*?"<>|]/g, '-')
}

export function parentsFirst(folders: Folder[]): Folder[] {
  const ordered: Folder[] = []
  const placed = new Set<string>()
  const pending = [...folders]
  while (pending.length) {
    const index = pending.findIndex(
      (f) => !f.parentId || placed.has(f.parentId) || !folders.some((o) => o.id === f.parentId)
    )
    const [next] = pending.splice(index === -1 ? 0 : index, 1)
    if (!next) break
    ordered.push(next)
    placed.add(next.id)
  }
  return ordered
}
