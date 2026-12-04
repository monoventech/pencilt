const norm = (path: string) => path.replace(/\/+$/, '')
const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/'))
const under = (path: string, root: string) => path === root || path.startsWith(`${root}/`)

export class MemoryFs {
  readonly files = new Map<string, string>()
  readonly dirs = new Set<string>([''])

  reset(...roots: string[]): void {
    this.files.clear()
    this.dirs.clear()
    this.dirs.add('')
    for (const root of roots) this.mkdir(root, true)
  }

  exists(path: string): boolean {
    const p = norm(path)
    return this.files.has(p) || this.dirs.has(p)
  }

  isDir(path: string): boolean {
    return this.dirs.has(norm(path))
  }

  mkdir(path: string, recursive = false): void {
    const p = norm(path)
    if (!recursive && !this.dirs.has(parentOf(p))) throw new Error(`No such directory: ${parentOf(p)}`)
    for (let dir = p; dir && !this.dirs.has(dir); dir = parentOf(dir)) this.dirs.add(dir)
  }

  list(path: string): { name: string; isDirectory: boolean }[] {
    const p = norm(path)
    if (!this.dirs.has(p)) throw new Error(`No such directory: ${p}`)
    const entries = new Map<string, boolean>()
    for (const file of this.files.keys()) if (parentOf(file) === p) entries.set(file.slice(p.length + 1), false)
    for (const dir of this.dirs) if (dir && parentOf(dir) === p) entries.set(dir.slice(p.length + 1), true)
    return [...entries].map(([name, isDirectory]) => ({ name, isDirectory }))
  }

  read(path: string): string {
    const content = this.files.get(norm(path))
    if (content === undefined) throw new Error(`File does not exist: ${path}`)
    return content
  }

  write(path: string, content: string): void {
    const p = norm(path)
    if (!this.dirs.has(parentOf(p))) throw new Error(`No such directory: ${parentOf(p)}`)
    this.files.set(p, content)
  }

  remove(path: string, recursive = false): void {
    const p = norm(path)
    if (this.files.delete(p)) return
    if (!this.dirs.has(p)) throw new Error(`No such path: ${p}`)
    const inside = [...this.files.keys(), ...this.dirs].some((other) => other !== p && under(other, p))
    if (inside && !recursive) throw new Error(`Directory not empty: ${p}`)
    for (const file of [...this.files.keys()]) if (under(file, p)) this.files.delete(file)
    for (const dir of [...this.dirs]) if (under(dir, p)) this.dirs.delete(dir)
  }

  rename(from: string, to: string): void {
    const source = norm(from)
    const target = norm(to)
    if (!this.dirs.has(parentOf(target))) throw new Error(`No such directory: ${parentOf(target)}`)
    const content = this.files.get(source)
    if (content !== undefined) {
      this.files.delete(source)
      this.files.set(target, content)
      return
    }
    if (!this.dirs.has(source)) throw new Error(`No such path: ${source}`)
    for (const file of [...this.files.keys()].filter((f) => under(f, source))) {
      this.files.set(target + file.slice(source.length), this.files.get(file)!)
      this.files.delete(file)
    }
    for (const dir of [...this.dirs].filter((d) => under(d, source))) {
      this.dirs.delete(dir)
      this.dirs.add(target + dir.slice(source.length))
    }
  }

  filesUnder(path: string): string[] {
    return [...this.files.keys()].filter((file) => under(file, norm(path)))
  }
}

export function tauriFs(memory: MemoryFs) {
  return {
    exists: async (path: string) => memory.exists(path),
    mkdir: async (path: string, options?: { recursive?: boolean }) => memory.mkdir(path, options?.recursive),
    readDir: async (path: string) =>
      memory.list(path).map(({ name, isDirectory }) => ({ name, isDirectory, isFile: !isDirectory, isSymlink: false })),
    readTextFile: async (path: string) => memory.read(path),
    writeTextFile: async (path: string, content: string) => memory.write(path, content),
    remove: async (path: string, options?: { recursive?: boolean }) => memory.remove(path, options?.recursive),
    rename: async (from: string, to: string) => memory.rename(from, to),
    stat: async (path: string) => {
      if (!memory.exists(path)) throw new Error(`No such path: ${path}`)
      return { isFile: !memory.isDir(path), isDirectory: memory.isDir(path), mtime: new Date(), birthtime: new Date() }
    }
  }
}

interface CapPath {
  path: string
  recursive?: boolean
  data?: string
}

export function capacitorFs(memory: MemoryFs) {
  return {
    Directory: { Documents: 'DOCUMENTS' },
    Encoding: { UTF8: 'utf8' },
    Filesystem: {
      stat: async ({ path }: CapPath) => {
        if (!memory.exists(path)) throw new Error('File does not exist')
        return { type: memory.isDir(path) ? 'directory' : 'file', mtime: Date.now(), ctime: Date.now(), size: 0 }
      },
      readFile: async ({ path }: CapPath) => ({ data: memory.read(path) }),
      writeFile: async ({ path, data, recursive }: CapPath) => {
        if (recursive) memory.mkdir(parentOf(norm(path)), true)
        memory.write(path, data ?? '')
        return { uri: path }
      },
      deleteFile: async ({ path }: CapPath) => {
        if (memory.isDir(path) || !memory.exists(path)) throw new Error('File does not exist')
        memory.remove(path)
      },
      mkdir: async ({ path, recursive }: CapPath) => {
        if (memory.exists(path)) throw new Error('Directory exists')
        memory.mkdir(path, recursive)
      },
      readdir: async ({ path }: CapPath) => ({
        files: memory.list(path).map(({ name, isDirectory }) => ({
          name,
          type: isDirectory ? 'directory' : 'file',
          size: 0,
          mtime: Date.now(),
          ctime: Date.now(),
          uri: name
        }))
      }),
      rmdir: async ({ path, recursive }: CapPath) => memory.remove(path, recursive)
    }
  }
}
