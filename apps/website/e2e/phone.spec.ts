import { expect, test } from '@playwright/test'

test('the phone menu opens and links work', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Open app' })).toBeVisible()
  await page.getByRole('button', { name: 'Menu' }).click()
  const menu = page.locator('#site-menu')
  await expect(menu.getByRole('link', { name: 'Changelog' })).toHaveCount(0)
  await menu.getByRole('link', { name: 'Download' }).click()
  await expect(page).toHaveURL(/\/download\/$/)
  await expect(page.locator('#site-menu')).toHaveCount(0)
})

test('phone pages have no horizontal scroll', async ({ page }) => {
  for (const path of ['/', '/download/', '/changelog/']) {
    await page.goto(path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})
