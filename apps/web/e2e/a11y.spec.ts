import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { openSeeded } from './helpers'

const scenes: { name: string; ui?: Record<string, unknown>; prefs?: Record<string, unknown>; path?: string }[] = [
  { name: 'write' },
  { name: 'read dark', ui: { view: 'read' }, prefs: { theme: 'dark' } },
  { name: 'split', ui: { view: 'split' } },
  { name: 'settings', path: '/settings' }
]

for (const scene of scenes) {
  test(`no serious accessibility violations: ${scene.name}`, async ({ page }) => {
    await openSeeded(page, scene)
    await page.waitForTimeout(300)
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
}

test('no serious accessibility violations: first run', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start writing' }).waitFor()
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
})
