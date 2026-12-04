import { expect, test } from '@playwright/test'

test('every tab icon loads, including /favicon.ico', async ({ page, request }) => {
  await page.goto('/')
  const hrefs = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href))
  expect(hrefs.length).toBeGreaterThanOrEqual(3)
  for (const href of [...hrefs, new URL('/favicon.ico', page.url()).href]) {
    const icon = await request.get(href)
    expect(icon.ok(), href).toBe(true)
    expect(icon.headers()['content-type'], href).toMatch(/^image\//)
  }
})
