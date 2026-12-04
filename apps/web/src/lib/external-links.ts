const OUTSIDE = new Set(['http:', 'https:', 'mailto:', 'tel:'])

function outsideUrl(anchor: HTMLAnchorElement, base: string): string | null {
  const href = anchor.getAttribute('href')
  if (!href || href.startsWith('#')) return null
  let url: URL
  try {
    url = new URL(href, base)
  } catch {
    return null
  }
  if (!OUTSIDE.has(url.protocol)) return null
  const web = url.protocol === 'http:' || url.protocol === 'https:'
  if (web && url.origin === new URL(base).origin && anchor.target !== '_blank') return null
  return url.href
}

export function routeExternalLinks(open: (url: string) => void): () => void {
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return
    const anchor = (event.target as Element | null)?.closest?.('a')
    if (!anchor) return
    const url = outsideUrl(anchor, window.location.href)
    if (!url) return
    event.preventDefault()
    event.stopPropagation()
    open(url)
  }
  const original = window.open
  document.addEventListener('click', onClick, true)
  window.open = ((target?: string | URL) => {
    if (target) open(String(target))
    return null
  }) as typeof window.open
  return () => {
    document.removeEventListener('click', onClick, true)
    window.open = original
  }
}
