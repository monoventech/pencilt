import { getTitle } from './markdown'

export interface BookChapter {
  title: string
  markdown: string
}

export function chapterParts(chapter: BookChapter): { title: string; body: string } {
  const heading = getTitle(chapter.markdown)
  if (!heading) return { title: chapter.title, body: chapter.markdown }
  return { title: heading, body: chapter.markdown.replace(/^\s*#[^\n]*\n?/, '') }
}
