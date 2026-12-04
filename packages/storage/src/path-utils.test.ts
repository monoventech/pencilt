import { describe, expect, test } from 'bun:test'
import { countWords } from './path-utils'

describe('countWords', () => {
  test('counts words the way the reader does, ignoring markdown marks', () => {
    expect(countWords('# Title\n\n- Done **bold**')).toBe(3)
  })

  test('skips code blocks', () => {
    expect(countWords('Before\n```\nconst x = 1\n```\nAfter')).toBe(2)
  })

  test('an empty note has no words', () => {
    expect(countWords('  \n# \n')).toBe(0)
  })
})
