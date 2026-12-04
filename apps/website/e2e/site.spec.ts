import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const RELEASE = {
  version: '9.9.9',
  publishedAt: '2026-11-18T10:00:00Z',
  assets: {
    dmg: { name: 'Pencilt_9.9.9_universal.dmg', size: 12_582_912 },
    exe: { name: 'Pencilt_9.9.9_x64-setup.exe', size: 6_291_456 }
  }
}

test.beforeEach(async ({ page }) => {
  await page.route('**/latest-release', (route) => route.fulfill({ json: RELEASE }))
})

test('home page tells the story in order', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Write in plain text. Read it like a book.')
  const headings = await page.getByRole('heading', { level: 2 }).allTextContents()
  expect(headings.slice(0, 6)).toEqual([
    'One note, start to finish',
    'Make it look the way you like',
    'Then read it like a book',
    'Write wherever you are',
    'Free and open source',
    'Start writing.'
  ])
  await expect(page.getByText('For macOS, Windows and Linux. Version 9.9.9.')).toBeVisible()
  const openSource = page.locator('#open-source')
  await expect(openSource).toContainText('MIT License')
  await expect(openSource).not.toContainText('$')
  await expect(openSource.getByText('Version history', { exact: true })).toBeVisible()
  await expect(openSource.getByRole('link', { name: 'View the code' })).toHaveAttribute(
    'href',
    'https://github.com/monoventech/pencilt'
  )
  await expect(page.getByText(/^Free and open source\. Also on /)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Pricing' })).toHaveCount(0)
  await expect(page.getByRole('banner').getByRole('link', { name: 'GitHub' })).toBeVisible()
})

test('the hero download button follows the visitor platform', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Download for (Mac|Windows|Linux)/ })).toBeVisible()
})

test('download page shows the release and highlights the detected platform', async ({ page }) => {
  await page.goto('/download/')
  await expect(page.getByText('Version 9.9.9, released November 2026. Free.')).toBeVisible()
  await expect(page.getByText('9.9.9 · 12.0 MB')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Download the .deb package' })).toHaveAttribute(
    'href',
    /download\/latest\/deb$/
  )
  await expect(page.getByRole('link', { name: 'Download .exe' })).toHaveAttribute('href', /download\/latest\/exe$/)
  await expect(page.getByText('9.9.9 · 6.0 MB')).toBeVisible()
})

test('download page still works when the release lookup fails', async ({ page }) => {
  await page.route('**/latest-release', (route) => route.fulfill({ status: 503 }))
  await page.goto('/download/')
  await expect(page.getByText('Free for macOS, Windows and Linux.')).toBeVisible()
  await expect(page.getByText(/Couldn't load the version details/)).toBeVisible()
})

test('changelog lists every release newest first', async ({ page }) => {
  await page.goto('/changelog/')
  const versions = await page.locator('ol > li p.font-mono').allTextContents()
  expect(versions[0]).toBe('0.3.0')
  expect(versions.at(-1)).toBe('0.1.1')
  await expect(page.getByRole('heading', { name: 'A new Pencilt' })).toBeVisible()
})

test('pages carry their own titles and the shared header', async ({ page }) => {
  for (const [path, title] of [
    ['/download/', 'Download · Pencilt'],
    ['/changelog/', 'Changelog · Pencilt'],
    ['/legal/privacy/', 'Privacy policy · Pencilt'],
    ['/legal/terms/', 'Terms of service · Pencilt']
  ]) {
    await page.goto(path)
    await expect(page).toHaveTitle(title)
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toContainText('© 2026 Monoven Ltd.')
  }
})

test('the theme toggle switches to dark and remembers it', async ({ page }) => {
  await page.goto('/')
  const themeColor = page.locator('meta[name="theme-color"]')
  await expect(themeColor).toHaveAttribute('content', '#fefcf8')
  await page.getByRole('button', { name: 'Switch to dark' }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(themeColor).toHaveAttribute('content', '#111316')
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(themeColor).toHaveAttribute('content', '#111316')
})

test('link previews use the Pencilt social image', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://pencilt.com/brand/og-image.png'
  )
  const image = await request.get('/brand/og-image.png')
  expect(image.ok()).toBe(true)
  expect(image.headers()['content-type']).toContain('image/png')
})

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

test('the footer and privacy page give the right addresses', async ({ page }) => {
  await page.goto('/legal/privacy/')
  const footer = page.getByRole('contentinfo')
  await expect(footer.getByRole('link', { name: 'Support' })).toHaveAttribute('href', 'mailto:support@monoven.com')
  await expect(footer.getByRole('link', { name: 'Email us' })).toHaveAttribute('href', 'mailto:hey@monoven.com')
  await expect(page.getByRole('main').getByRole('link', { name: 'hey@monoven.com' })).toBeVisible()
  await expect(page.locator('a[href*="hello@monoven.com"]')).toHaveCount(0)
})

test('only links to other sites open in a new tab', async ({ page }) => {
  for (const path of ['/', '/download/', '/changelog/', '/legal/privacy/', '/legal/terms/']) {
    await page.goto(path)
    const elsewhere = page.locator('a[href^="http"]:not([href*="/download/latest/"])')
    await expect(elsewhere.first(), path).toBeAttached()
    for (const link of await elsewhere.all()) {
      const where = `${path} → ${await link.getAttribute('href')}`
      await expect(link, where).toHaveAttribute('target', '_blank')
      await expect(link, where).toHaveAttribute('rel', /\bnoopener\b/)
    }
    for (const link of await page.locator('a:not([href^="http"]), a[href*="/download/latest/"]').all()) {
      await expect(link, `${path} → ${await link.getAttribute('href')}`).not.toHaveAttribute('target')
    }
  }
})

test('screen readers hear that a link opens a new tab', async ({ page }) => {
  await page.goto('/')
  const footer = page.getByRole('contentinfo')
  for (const link of [
    page.locator('#open-source').getByRole('link', { name: 'Start writing' }),
    page.locator('#open-source').getByRole('link', { name: 'View the code' }),
    footer.getByRole('link', { name: 'Monoven', exact: true }),
    footer.getByRole('link', { name: 'Made by Monoven' })
  ]) {
    await expect(link).toHaveAccessibleDescription(/new tab/i)
  }
})

test('unknown pages show a helpful 404', async ({ page }) => {
  const response = await page.goto('/no-such-page/')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page isn’t here.')
})

for (const path of ['/', '/download/', '/changelog/', '/legal/privacy/']) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path)
    await page.waitForTimeout(300)
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
}
