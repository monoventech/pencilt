import { loadChangelog } from '#lib/changelog.ts'

export function load() {
  return { entries: loadChangelog() }
}
