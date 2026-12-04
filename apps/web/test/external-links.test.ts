import { routeExternalLinks } from '#lib/external-links.ts'
import { afterEach, expect, test } from 'bun:test'

let undo: (() => void) | null = null

afterEach(() => {
  undo?.()
  undo = null
  document.body.innerHTML = ''
})

function click(html: string): { opened: string[]; prevented: boolean } {
  const opened: string[] = []
  undo = routeExternalLinks((url) => opened.push(url))
  document.body.innerHTML = html
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
  document.querySelector('a')!.dispatchEvent(event)
  return { opened, prevented: event.defaultPrevented }
}

test('web links open outside the app', () => {
  const result = click('<a href="https://pencilt.com/changelog" target="_blank">Changelog</a>')
  expect(result.opened).toEqual(['https://pencilt.com/changelog'])
  expect(result.prevented).toBe(true)
})

test('email links open the mail app', () => {
  expect(click('<a href="mailto:support@monoven.com">Email support</a>').opened).toEqual(['mailto:support@monoven.com'])
})

test('links to a heading in the same note stay in the app', () => {
  const result = click('<a href="#three-rules">Three rules</a>')
  expect(result.opened).toEqual([])
  expect(result.prevented).toBe(false)
})

test('window.open goes outside the app, and undo restores it', () => {
  const opened: string[] = []
  const original = window.open
  undo = routeExternalLinks((url) => opened.push(url))
  window.open('https://example.com/', '_blank')
  expect(opened).toEqual(['https://example.com/'])
  undo()
  undo = null
  expect(window.open).toBe(original)
})
