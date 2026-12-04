import { expect, test } from '@playwright/test'

test('a fresh browser shows the welcome screen and starts a note', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Write in plain text.')
  await expect(page.getByText('Notes stay in this browser.')).toBeVisible()

  await page.getByRole('button', { name: 'Start writing' }).click()
  const editor = page.locator('.cm-content')
  await expect(editor).toBeVisible()
  await editor.click()
  await page.keyboard.type('# Groceries\n\nOat milk and lemons.')
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible({ timeout: 5000 })

  await expect(page.getByRole('button', { name: 'Groceries', exact: true })).toBeVisible({ timeout: 5000 })
  await page.reload()
  await expect(page.locator('.cm-content')).toContainText('Oat milk and lemons.')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0)
})

test('dropped markdown files are imported', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start writing' }).waitFor()
  const buffer = await page.evaluateHandle(() => {
    const transfer = new DataTransfer()
    transfer.items.add(new File(['# Imported\n\nHello from a file.'], 'Imported.md', { type: 'text/markdown' }))
    return transfer
  })
  await page.dispatchEvent('body', 'drop', { dataTransfer: buffer })
  await expect(page.getByText('Imported 1 note.')).toBeVisible()
  await expect(page.locator('.cm-content')).toContainText('Hello from a file.')
})
