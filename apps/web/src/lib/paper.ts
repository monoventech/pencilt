import { getPrefs, resolvedMode } from '#lib/stores/prefs.svelte.ts'
import { customPaper, PAPERS, paperVars, resolvePaper, varsToStyle, type Paper } from '@pencilt/themes'
import { fontStack } from '@pencilt/ui'

export function currentPaper(): Paper {
  const prefs = getPrefs()
  return resolvePaper(prefs.paper, prefs.customPapers)
}

export function allPapers(): Paper[] {
  return [...PAPERS, ...getPrefs().customPapers.map(customPaper)]
}

export function paperStyle(textSize?: number): string {
  const prefs = getPrefs()
  return varsToStyle(
    paperVars(currentPaper(), resolvedMode(), {
      textSize: textSize ?? prefs.textSize,
      lineLength: prefs.lineLength,
      fontStack: fontStack(prefs.readingFont)
    })
  )
}
