import { expect, test } from '@playwright/test'
import { mod, openSeeded } from './helpers'

test('the palette finds commands and notes from the keyboard', async ({ page }) => {
  await openSeeded(page)
  await page.keyboard.press(`${mod}+p`)
  const palette = page.getByRole('dialog', { name: 'Command palette' })
  await expect(palette).toBeVisible()
  await page.keyboard.type('tide')
  await expect(palette.getByRole('option', { name: /Tide tables and other clocks/ })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(palette).toBeHidden()
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Tide tables and other clocks')
})

test('palette commands run', async ({ page }) => {
  await openSeeded(page)
  await page.getByRole('button', { name: /Search or jump to/ }).click()
  await page.keyboard.type('dark window')
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test('escape closes the palette and an empty search says so', async ({ page }) => {
  await openSeeded(page)
  await page.keyboard.press(`${mod}+p`)
  await page.keyboard.type('zzzzqqq')
  await expect(page.getByText(/Nothing matches/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeHidden()
})
