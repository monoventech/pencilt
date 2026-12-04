import { expect, test } from '@playwright/test'
import { openSeeded } from './helpers'

function holdOlderLibrary(): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('pencilt', 1)
    request.onupgradeneeded = () => {
      const db = request.result
      const docs = db.createObjectStore('documents', { keyPath: 'id' })
      docs.createIndex('by-folder', 'folderId')
      docs.createIndex('by-updated', 'updatedAt')
      docs.createIndex('by-title', 'title')
      docs.createIndex('by-tags', 'tags', { multiEntry: true })
      const folders = db.createObjectStore('folders', { keyPath: 'id' })
      folders.createIndex('by-parent', 'parentId')
      folders.createIndex('by-sort', 'sortOrder')
      db.createObjectStore('settings')
      const at = new Date().toISOString()
      docs.put({
        id: 'kept',
        title: 'Harbour log',
        content: '# Harbour log\n\nStill here.',
        folderId: null,
        isFavorite: false,
        tags: [],
        sortOrder: 0,
        metadata: {},
        createdAt: at,
        updatedAt: at
      })
    }
    request.onsuccess = () => {
      ;(window as unknown as { held: IDBDatabase }).held = request.result
      localStorage.setItem('pencilt:onboarded', '1')
      resolve()
    }
    request.onerror = () => reject(request.error)
  })
}

function openNewerLibrary(): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('pencilt', 99)
    request.onsuccess = () => {
      const db = request.result
      const get = db.transaction('documents').objectStore('documents').get('note-slowly')
      get.onsuccess = () => {
        resolve((get.result as { content: string }).content)
        db.close()
      }
    }
    request.onerror = () => reject(request.error)
  })
}

test('an older Pencilt open in another tab gets a clear message, and the notes open once it closes', async ({
  context,
  page
}) => {
  const older = await context.newPage()
  await older.goto('/site.webmanifest')
  await older.evaluate(holdOlderLibrary)

  await page.goto('/')
  const message = page.getByRole('heading', { name: 'Close Pencilt in your other tabs' })
  await expect(message).toBeVisible()
  await older.close()
  await expect(message).toBeHidden()
  await expect(page.getByText('Harbour log').first()).toBeVisible()
})

test('a newer Pencilt in another tab gets the library after this tab saves what was typed', async ({
  context,
  page
}) => {
  await openSeeded(page)
  await page.locator('.cm-content').click()
  await page.keyboard.type('Last words. ')
  const reloaded = page.waitForEvent('load')

  const newer = await context.newPage()
  await newer.goto('/site.webmanifest')
  expect(await newer.evaluate(openNewerLibrary)).toContain('Last words. ')
  await reloaded
})
