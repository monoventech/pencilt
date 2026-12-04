import { expect, test } from '@playwright/test'
import { editorText, mod, openSeeded } from './helpers'

async function openHistory(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'Note actions' }).click()
  await page.getByRole('menuitem', { name: 'Version history' }).click()
  return page.getByRole('dialog', { name: 'Version history' })
}

test('version history shows the earlier text and brings it back', async ({ page }) => {
  await openSeeded(page)
  await page.locator('.cm-content').click()
  await page.keyboard.press(`${mod}+End`)
  await page.keyboard.type('\n\nA line I will regret.')

  const history = await openHistory(page)
  const versions = history.getByRole('button', { name: /words$/ })
  await expect(versions).toHaveCount(1)
  await versions.first().click()
  await expect(history.getByRole('region', { name: 'Preview' })).toContainText('# On writing slowly')
  await expect(history.getByRole('region', { name: 'Preview' })).not.toContainText('A line I will regret.')

  await history.getByRole('button', { name: 'Restore this version' }).click()
  await expect(history).toBeHidden()
  await expect(page.getByText(/^Restored the version from today at/)).toBeVisible()
  expect(await editorText(page)).not.toContain('A line I will regret.')

  const again = await openHistory(page)
  await expect(again.getByRole('button', { name: /words$/ })).toHaveCount(2)
  await again
    .getByRole('button', { name: /words$/ })
    .first()
    .click()
  await expect(again.getByRole('region', { name: 'Preview' })).toContainText('A line I will regret.')
})

test('a note with no earlier versions says so', async ({ page }) => {
  await openSeeded(page)
  const history = await openHistory(page)
  await expect(history.getByText('No earlier versions yet.')).toBeVisible()
  await expect(history.getByRole('button', { name: 'Restore this version' })).toHaveCount(0)
})
