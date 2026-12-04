import { expect, test } from '@playwright/test'
import { mod, openSeeded } from './helpers'

test.beforeEach(async ({ page }) => {
  await openSeeded(page)
})

test('folders show counts and filter the note list', async ({ page }) => {
  const library = page.getByRole('complementary', { name: 'Library' })
  await expect(library.getByRole('button', { name: /All notes\s*8/ })).toBeVisible()
  await expect(library.getByRole('button', { name: /Field notes\s*5/ })).toBeVisible()
  await library.getByRole('button', { name: /Work\s*1/ }).click()
  await expect(library.getByRole('list', { name: 'Notes in Work' }).getByRole('button')).toHaveCount(1)
  await expect(library.getByText('Zine export checklist')).toBeVisible()
})

test('the breadcrumb and header follow the open note', async ({ page }) => {
  const header = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect(header).toContainText('Field notes')
  await expect(header).toContainText('On writing slowly')
  await page.getByRole('button', { name: /Tide tables and other clocks/ }).click()
  await expect(header).toContainText('Tide tables and other clocks')
})

test('a new note opens in the selected folder', async ({ page }) => {
  await page.getByRole('button', { name: 'New note' }).click()
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Untitled')
  await expect(page.getByRole('button', { name: /Field notes\s*6/ })).toBeVisible()
})

test('notes can be renamed with F2', async ({ page }) => {
  await page.locator('.cm-content').click()
  await page.keyboard.press('F2')
  const dialog = page.getByRole('dialog', { name: 'Rename note' })
  await dialog.getByLabel('Note name').fill('On writing quickly')
  await dialog.getByRole('button', { name: 'Rename' }).click()
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('On writing quickly')
})

test('folders can be created, and notes moved and deleted', async ({ page }) => {
  await page.getByRole('button', { name: 'New folder' }).first().click()
  const create = page.getByRole('dialog', { name: 'New folder' })
  await create.getByLabel('Folder name').fill('Letters')
  await create.getByRole('button', { name: 'Create folder' }).click()
  await expect(page.getByRole('button', { name: /Letters\s*0/ })).toBeVisible()

  await page.getByRole('button', { name: /All notes/ }).click()
  await page.getByRole('button', { name: /Loose ends/ }).click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Move to a folder' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Letters' }).click()
  await expect(page.getByRole('button', { name: /Letters\s*1/ })).toBeVisible()

  await page.getByRole('button', { name: /Loose ends/ }).click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete note' }).click()
  await expect(page.getByRole('button', { name: /Letters\s*0/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /All notes\s*7/ })).toBeVisible()
})

test('the library can be hidden with the keyboard', async ({ page }) => {
  await page.keyboard.press(`${mod}+Backslash`)
  await expect(page.getByRole('complementary', { name: 'Library' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Show library' }).click()
  await expect(page.getByRole('complementary', { name: 'Library' })).toBeVisible()
})

test('note actions are reachable without right-clicking', async ({ page }) => {
  await page.getByRole('button', { name: 'Note actions' }).click()
  await page.getByRole('menuitem', { name: /Duplicate/ }).click()
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('On writing slowly copy')
  await page.getByRole('button', { name: 'Note actions' }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete note' }).click()
  await expect(page.getByRole('button', { name: /All notes\s*8/ })).toBeVisible()
})

test('search stays one click away when the library is hidden', async ({ page }) => {
  await page.getByRole('button', { name: 'Hide library' }).click()
  await page.getByRole('button', { name: 'Search notes and commands' }).click()
  await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible()
})
