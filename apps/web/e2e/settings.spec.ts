import { expect, test } from '@playwright/test'
import { mod, openSeeded } from './helpers'

test('appearance changes apply straight away', async ({ page }) => {
  await openSeeded(page)
  await page.keyboard.press(`${mod}+Comma`)
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await page.getByRole('radio', { name: 'Dark' }).check()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByRole('radio', { name: 'Technical' }).check()
  await expect(page.getByLabel('Reading type')).toHaveValue('Hanken Grotesk')
  await page.getByRole('button', { name: 'Close settings' }).click()
  await page.getByRole('tab', { name: 'Read' }).click()
  await expect(page.getByRole('button', { name: /Paper: Technical/ })).toBeVisible()
})

test('every settings tab opens', async ({ page }) => {
  await openSeeded(page, { path: '/settings' })
  for (const [tab, text] of [
    ['Writing', 'Format bar on selection'],
    ['Files', 'Where your notes live'],
    ['Shortcuts', 'Open the command palette'],
    ['About', 'Monoven Ltd']
  ]) {
    await page.getByRole('tab', { name: tab }).click()
    await expect(page.getByRole('tabpanel')).toContainText(text)
  }
})

test('shortcuts can be rebound and reset', async ({ page }) => {
  await openSeeded(page, { path: '/settings?tab=shortcuts' })
  await page.getByRole('button', { name: /Change the shortcut for Show or hide the library/ }).click()
  await page.keyboard.press(`${mod}+Shift+L`)
  await expect(page.getByRole('button', { name: /Change the shortcut for Show or hide the library/ })).toContainText(
    /L/
  )
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page.getByRole('button', { name: /Change the shortcut for Show or hide the library/ })).toContainText(
    '\\'
  )
})

test('About settings offer a way to email support', async ({ page }) => {
  await openSeeded(page, { path: '/settings?tab=about' })
  await expect(page.getByRole('link', { name: 'Email support' })).toHaveAttribute('href', 'mailto:support@monoven.com')
  await expect(page.getByRole('link', { name: 'Source code on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/monoventech/pencilt'
  )
})
