import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { openSeeded } from './helpers'

test('markdown export downloads the note unchanged', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: 'Export' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: /Export as Markdown/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('On writing slowly.md')
  const text = await readFile((await file.path())!, 'utf8')
  expect(text).toContain('**plain file**')
})

test('html export carries the paper styles', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: 'Export' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: /Export as HTML/ }).click()
  const html = await readFile((await (await download).path())!, 'utf8')
  expect(html).toContain('class="pencilt-paper"')
  expect(html).toContain('--pp-canvas')
  expect(html).toContain('<h1 id="on-writing-slowly"')
})

test('pdf export produces a pdf', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: 'Export' }).click()
  const download = page.waitForEvent('download', { timeout: 30_000 })
  await page.getByRole('menuitem', { name: /Export as PDF/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('On writing slowly.pdf')
  const bytes = await readFile((await file.path())!)
  expect(bytes.subarray(0, 4).toString()).toBe('%PDF')
})

test('all notes download as a zip of markdown files', async ({ page }) => {
  await openSeeded(page, { path: '/settings?tab=files' })
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download all notes' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^Pencilt notes \d{4}-\d{2}-\d{2}\.zip$/)
  const bytes = await readFile((await file.path())!)
  expect(bytes.readUInt32LE(0)).toBe(0x04034b50)
  expect(bytes.toString('latin1')).toContain('Pencilt/Field notes/On writing slowly.md')
})

test('epub export makes an ebook of the note', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: 'Export' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: /Export as EPUB/ }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('On writing slowly.epub')
  const bytes = await readFile((await file.path())!)
  expect(bytes.subarray(30, 58).toString()).toBe('mimetypeapplication/epub+zip')
  const text = bytes.toString('utf8')
  expect(text).toContain('<h1>On writing slowly</h1>')
  expect(text).toContain('<p>Most of what I write starts as a mess in a plain file.')
})

async function exportFolderBook(page: import('@playwright/test').Page, format: 'PDF' | 'EPUB' | 'HTML') {
  await page
    .getByRole('button', { name: /^Field notes/ })
    .first()
    .click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Export as a book' }).click()
  const dialog = page.getByRole('dialog', { name: 'Export “Field notes” as a book' })
  await expect(dialog).toContainText('5 notes become 5 chapters')
  await dialog.getByRole('radio', { name: format }).check()
  const download = page.waitForEvent('download', { timeout: 30_000 })
  await dialog.getByRole('button', { name: 'Export book' }).click()
  return download
}

test('a folder exports as an ebook with a chapter per note, in title order', async ({ page }) => {
  await openSeeded(page)
  const file = await exportFolderBook(page, 'EPUB')
  expect(file.suggestedFilename()).toBe('Field notes.epub')
  const text = (await readFile((await file.path())!)).toString('utf8')
  expect(text).toContain('OEBPS/chapter-5.xhtml')
  expect(text.indexOf('>A list of good verbs<')).toBeGreaterThan(-1)
  expect(text.indexOf('>A list of good verbs<')).toBeLessThan(text.indexOf('>Tide tables and other clocks<'))
})

test('a folder exports as a PDF book with a title page and contents', async ({ page }) => {
  await openSeeded(page)
  const file = await exportFolderBook(page, 'PDF')
  expect(file.suggestedFilename()).toBe('Field notes.pdf')
  const bytes = await readFile((await file.path())!)
  expect(bytes.subarray(0, 4).toString()).toBe('%PDF')
  expect(bytes.toString('latin1').match(/\/Type \/Page[^s]/g)?.length ?? 0).toBeGreaterThanOrEqual(7)
})
