import { PAPER_CSS } from '@pencilt/themes'
import { sanitizeHTML } from './sanitize'

const handledContainers = new WeakSet<HTMLElement>()
const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:'])

function setupLinkHandler(container: HTMLElement): void {
  if (handledContainers.has(container)) return
  handledContainers.add(container)

  container.addEventListener('click', (event) => {
    const anchor = (event.target as HTMLElement).closest('a')
    if (!anchor || !container.contains(anchor)) return
    const href = anchor.getAttribute('href')
    if (!href) return
    event.preventDefault()

    if (href.startsWith('#')) {
      const id = decodeURIComponent(href.slice(1))
      container.querySelector(`[id="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }

    try {
      const url = new URL(href, window.location.href)
      if (SAFE_PROTOCOLS.has(url.protocol)) window.open(url.href, '_blank', 'noopener,noreferrer')
    } catch {
      // Ignore links that are not valid URLs.
    }
  })
}

export function ensurePaperStyles(): void {
  if (typeof document === 'undefined' || document.getElementById('pencilt-paper-css')) return
  const style = document.createElement('style')
  style.id = 'pencilt-paper-css'
  style.textContent = PAPER_CSS
  document.head.appendChild(style)
}

export function renderPreview(html: string, container: HTMLElement): void {
  ensurePaperStyles()
  container.innerHTML = sanitizeHTML(html)
  setupLinkHandler(container)
}

export function getScrollSyncPosition(sourceTop: number, sourceRange: number, targetRange: number): number {
  if (sourceRange <= 0) return 0
  return (sourceTop / sourceRange) * targetRange
}
