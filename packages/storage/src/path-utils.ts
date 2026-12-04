/**
 * Convert a relative file path to a deterministic document/folder ID.
 * Uses base64url encoding so it's safe for use as keys.
 * Handles non-ASCII characters by UTF-8 encoding first.
 */
export function pathToId(relativePath: string): string {
  const bytes = new TextEncoder().encode(relativePath)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Convert a document/folder ID back to the original relative path.
 */
export function idToPath(id: string): string {
  let b64 = id.replace(/-/g, '+').replace(/_/g, '/')
  while (b64.length % 4) b64 += '='
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

/**
 * Sanitize a string for use as a filename.
 * Replaces characters that are invalid on Windows/macOS/Linux.
 */
export function sanitizeFilename(name: string): string {
  return name.replace(/[/\\:*?"<>|]/g, '_').trim() || 'untitled'
}

/**
 * Ensure a filename has the given extension.
 */
export function ensureExtension(filename: string, ext: string = '.md'): string {
  if (!filename.endsWith(ext)) return filename + ext
  return filename
}

/**
 * Strip .md or .markdown extension from a filename to get the document title.
 */
export function stripExtension(filename: string): string {
  return filename.replace(/\.(md|markdown|txt)$/, '')
}

// Keep in step with getReadingStats in @pencilt/editor.
export function countWords(text: string): number {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`~\-[\]()|]/g, ' ')
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length
}
