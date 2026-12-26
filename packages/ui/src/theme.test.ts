import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { contrast, tokensOf } from './contrast.ts'

const css = readFileSync(new URL('theme.css', import.meta.url), 'utf8')

// Text needs 4.5:1; field borders and the focus ring are UI parts, 3:1 (WCAG 1.4.11).
const TEXT = [
  ['foreground', 'background'],
  ['muted-foreground', 'background'],
  ['foreground', 'card'],
  ['muted-foreground', 'card'],
  ['primary-foreground', 'primary'],
  ['primary', 'background'],
  ['primary', 'card'],
  ['destructive', 'background'],
  ['destructive', 'card'],
  ['sidebar-foreground', 'sidebar'],
  ['sidebar-accent-foreground', 'sidebar-accent'],
  ['sidebar-primary-foreground', 'sidebar-primary'],
]
const PARTS = [
  ['input', 'background'],
  ['ring', 'background'],
  ['ring', 'card'],
]

describe.each([':root', '.dark'])('%s', (selector) => {
  const tokens = tokensOf(css, selector)
  const ratio = (first: string, second: string) => contrast(tokens.get(first) ?? '', tokens.get(second) ?? '')

  test.each(TEXT)('keeps %s readable on %s', (text, back) => {
    expect(ratio(text, back)).toBeGreaterThanOrEqual(4.5)
  })

  test.each(PARTS)('keeps %s visible on %s', (part, back) => {
    expect(ratio(part, back)).toBeGreaterThanOrEqual(3)
  })
})
