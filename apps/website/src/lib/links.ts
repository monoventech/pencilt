export const NEW_TAB_NOTE = 'new-tab-note'

export function linkTo(href: string) {
  if (!href.startsWith('http')) return { href }
  return { href, target: '_blank', rel: 'noopener', 'aria-describedby': NEW_TAB_NOTE }
}
