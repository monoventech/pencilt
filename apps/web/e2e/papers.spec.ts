import { expect, test } from '@playwright/test'
import { openSeeded } from './helpers'

test('you can make your own paper, read on it and delete it', async ({ page }) => {
  await openSeeded(page, { path: '/settings' })
  await page.getByRole('button', { name: 'Make your own paper' }).click()

  const editor = page.getByRole('dialog', { name: 'New paper' })
  await editor.getByLabel('Name').fill('Sea')
  await editor.getByLabel('Reading type').selectOption('Courier Prime')
  await editor.getByRole('radio', { name: 'Indented' }).check()
  await editor.getByLabel('Light page colour').fill('#e8f4f8')
  await expect(editor.getByRole('region', { name: 'Preview' }).locator('.pencilt-paper').first()).toHaveCSS(
    'background-color',
    'rgb(232, 244, 248)'
  )
  await editor.getByRole('button', { name: 'Save paper' }).click()
  await expect(editor).toBeHidden()
  await expect(page.getByRole('radio', { name: 'Sea' })).toBeChecked()
  await expect(page.getByLabel('Reading type')).toHaveValue('Courier Prime')

  await page.getByRole('button', { name: 'Close settings' }).click()
  await page.getByRole('tab', { name: 'Read' }).click()
  await expect(page.getByRole('button', { name: 'Paper: Sea' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Paper: Sea' })).toBeVisible()

  await page.goto('/settings')
  await page.getByRole('button', { name: 'Edit Sea' }).click()
  const edit = page.getByRole('dialog', { name: 'Edit “Sea”' })
  await edit.getByRole('button', { name: 'Delete paper' }).click()
  await edit.getByRole('button', { name: 'Delete for good' }).click()
  await expect(page.getByRole('radio', { name: 'Sea' })).toHaveCount(0)
  await expect(page.getByRole('radio', { name: 'Editorial' })).toBeChecked()
})

test('a paper with hard-to-read colours gets a warning', async ({ page }) => {
  await openSeeded(page, { path: '/settings' })
  await page.getByRole('button', { name: 'Make your own paper' }).click()
  const editor = page.getByRole('dialog', { name: 'New paper' })
  await expect(editor.getByText('too close to read comfortably')).toHaveCount(0)
  await editor.getByLabel('Light text colour').fill('#eeeeee')
  await expect(editor.getByText('The text and page colours are too close to read comfortably.')).toBeVisible()
})
