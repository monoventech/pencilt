import { expect, test } from '@playwright/test'
import { editorText, mod, openSeeded } from './helpers'

test('write view keeps markdown marks visible', async ({ page }) => {
  await openSeeded(page)
  const text = await editorText(page)
  expect(text).toContain('# On writing slowly')
  expect(text).toContain('**plain file**')
})

test('formatting shortcuts wrap the selection', async ({ page }) => {
  await openSeeded(page)
  await page.locator('.cm-content').click()
  await page.keyboard.press(`${mod}+End`)
  await page.keyboard.type('\n\nslow')
  await page.keyboard.press('Shift+Home')
  await page.keyboard.press(`${mod}+b`)
  expect(await editorText(page)).toContain('**slow**')
  await expect(page.getByRole('toolbar', { name: 'Format selection' })).toBeVisible()
})

test('read view typesets the note with an outline', async ({ page }) => {
  await openSeeded(page, { ui: { view: 'read', libraryOpen: false } })
  const article = page.getByRole('article', { name: 'On writing slowly' })
  await expect(article.getByRole('heading', { level: 1 })).toHaveText('On writing slowly')
  await expect(article.locator('.paper-meta')).toContainText('Field notes')
  await expect(article.locator('.paper-meta')).toContainText('min read')
  await expect(page.getByRole('navigation', { name: 'On this page' })).toContainText('Three rules I keep')
  await expect(page.getByText(/Focus mode/)).toBeVisible()
  await expect(article.locator('table')).toBeVisible()
})

test('ticking a task in read view updates the source', async ({ page }) => {
  await openSeeded(page, { ui: { view: 'read' } })
  await page.getByRole('checkbox', { name: 'Mark as done' }).click()
  await page.getByRole('tab', { name: 'Write' }).click()
  await expect(page.locator('.cm-content')).toContainText('- [x] Find a better title.')
})

test('split view shows source and preview side by side', async ({ page }) => {
  await openSeeded(page, { ui: { view: 'split' } })
  await expect(page.getByRole('region', { name: 'Markdown source' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Rendered preview' })).toContainText('Preview · Paper: Editorial')
  await page.locator('.cm-content').click()
  await page.keyboard.press(`${mod}+End`)
  await page.keyboard.type('\n\nA new closing line.')
  await expect(page.getByRole('region', { name: 'Rendered preview' })).toContainText('A new closing line.')
})

test('view tabs switch with the keyboard', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('tab', { name: 'Write' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Split' })).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press(`${mod}+Alt+3`)
  await expect(page.getByRole('tab', { name: 'Read' })).toHaveAttribute('aria-selected', 'true')
})

test('view shortcuts switch views from inside the editor without editing the note', async ({ page }) => {
  await openSeeded(page)
  const before = await editorText(page)
  await page.locator('.cm-content').click()
  await page.keyboard.press(`${mod}+Alt+3`)
  await expect(page.getByRole('tab', { name: 'Read' })).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press(`${mod}+Alt+1`)
  await expect(page.getByRole('tab', { name: 'Write' })).toHaveAttribute('aria-selected', 'true')
  expect(await editorText(page)).toBe(before)
})

test('a failed save says so in the header', async ({ page }) => {
  await openSeeded(page)
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('The disk is full.', 'QuotaExceededError')
    }
  })
  await page.locator('.cm-content').click()
  await page.keyboard.press(`${mod}+End`)
  await page.keyboard.type(' More.')
  await expect(page.getByRole('status').filter({ hasText: 'Not saved' })).toBeVisible()
})
