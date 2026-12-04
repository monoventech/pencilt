import type { Page } from '@playwright/test'
import { SEED_FOLDERS, SEED_NOTES, seedLibrary } from './seed'

export const mod = process.platform === 'darwin' ? 'Meta' : 'Control'

export async function openSeeded(
  page: Page,
  options: { prefs?: Record<string, unknown>; ui?: Record<string, unknown>; path?: string } = {}
): Promise<void> {
  await page.goto('/')
  await page.evaluate(seedLibrary, { folders: SEED_FOLDERS, notes: SEED_NOTES })
  await page.evaluate(
    ({ prefs, ui }) => {
      localStorage.setItem('pencilt:onboarded', '1')
      localStorage.setItem('pencilt:prefs', JSON.stringify(prefs))
      localStorage.setItem('pencilt:ui', JSON.stringify({ view: 'write', libraryOpen: true, ...ui }))
      localStorage.setItem('pencilt:session', JSON.stringify({ activeId: 'note-slowly', folder: 'folder-field' }))
    },
    { prefs: options.prefs ?? {}, ui: options.ui ?? {} }
  )
  await page.goto(options.path ?? '/')
  await page.getByRole('main').waitFor()
}

export async function editorText(page: Page): Promise<string> {
  return page.locator('.cm-content').innerText()
}
