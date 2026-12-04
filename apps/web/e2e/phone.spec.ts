import { expect, test } from '@playwright/test'
import { openSeeded } from './helpers'

test('phone library opens a note, writes and reads', async ({ page }) => {
  await openSeeded(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Field notes' })).toBeVisible()
  await page.getByRole('button', { name: /On writing slowly/ }).click()
  await expect(page.getByRole('tab', { name: 'Write' })).toHaveAttribute('aria-selected', 'true')
  await page.locator('.cm-content').click()
  await expect(page.getByRole('toolbar', { name: 'Markdown keys' })).toBeVisible()
  await page.getByRole('tab', { name: 'Read' }).click()
  await expect(page.getByRole('progressbar', { name: 'Reading progress' })).toBeAttached()
  await page.getByRole('button', { name: 'Field notes' }).click()
  await expect(page.getByRole('button', { name: 'Search notes' })).toBeVisible()
})

test('phone search sheet runs commands', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: 'Search notes' }).click()
  await page.keyboard.type('verbs')
  await page.getByRole('option', { name: /A list of good verbs/ }).click()
  await expect(page.locator('.cm-content')).toContainText('Hold, carry, mend')
})

test('folder chips filter the list', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: 'Work', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Work' })).toBeVisible()
  await expect(page.getByText('1 note')).toBeVisible()
})

test('folders can be renamed on a phone', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: 'Folder actions' }).click()
  await page.getByRole('button', { name: 'Rename folder' }).click()
  const dialog = page.getByRole('dialog', { name: 'Rename folder' })
  await dialog.getByLabel('Folder name').fill('Field notebook')
  await dialog.getByRole('button', { name: 'Rename', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Field notebook' })).toBeVisible()
})

test('a failed save says so on a phone', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: /On writing slowly/ }).click()
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('The disk is full.', 'QuotaExceededError')
    }
  })
  await page.locator('.cm-content').click()
  await page.keyboard.type(' More.')
  await expect(page.getByRole('status').filter({ hasText: 'Not saved' })).toBeVisible()
})

test('a short note reads to the end straight away', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: 'Work', exact: true }).click()
  await page.getByRole('button', { name: /Zine export checklist/ }).click()
  await page.getByRole('tab', { name: 'Read' }).click()
  await expect(page.getByText('Zine export checklist · End of note')).toBeVisible()
})

test('the page asks phone browsers to fit itself above the keyboard', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /interactive-widget=resizes-content/)
})

test('version history works on a phone', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: /On writing slowly/ }).click()
  await page.locator('.cm-content').click()
  await page.keyboard.type('Second thoughts. ')
  await page.getByRole('button', { name: 'Note actions' }).click()
  await page.getByRole('button', { name: 'Version history' }).click()

  const history = page.getByRole('dialog', { name: 'Version history' })
  await history
    .getByRole('button', { name: /words$/ })
    .first()
    .click()
  await expect(history.getByRole('region', { name: 'Preview' })).not.toContainText('Second thoughts.')
  await history.getByRole('button', { name: 'Restore this version' }).click()
  await expect(history).toBeHidden()
  await expect(page.locator('.cm-content')).not.toContainText('Second thoughts.')
})
