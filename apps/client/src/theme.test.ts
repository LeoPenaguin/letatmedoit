import { readFileSync } from 'node:fs'
import { contrast, tokensOf } from '@letatmedoit/ui/contrast.ts'
import { expect, test } from 'vitest'

const tokens = tokensOf(readFileSync(new URL('theme.css', import.meta.url), 'utf8'), ':root')
const colour = (name: string) => tokens.get(name) ?? ''

const mix = (first: string, second: string, part: number) =>
  `#${[1, 3, 5]
    .map((start) => {
      const [from = 0, to = 0] = [first, second].map((hex) => Number.parseInt(hex.slice(start, start + 2), 16))
      return Math.round(from + (to - from) * part)
        .toString(16)
        .padStart(2, '0')
    })
    .join('')}`

// Every tenth of the way, from one end of a gradient to the other.
const along = (name: string) => {
  const [from, middle, to] = ['from', 'middle', 'to'].map((step) => colour(`${name}-${step}`)) as [
    string,
    string,
    string,
  ]
  return Array.from({ length: 11 }, (_, i) => (i <= 5 ? mix(from, middle, i / 5) : mix(middle, to, (i - 5) / 5)))
}

// Text needs 4.5:1; field borders and the focus ring are UI parts, 3:1 (WCAG 1.4.11).
test.each([
  ['foreground', 'background'],
  ['foreground', 'accent'],
  ['foreground', 'chosen'],
  ['foreground', 'muted'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'accent'],
  ['muted-foreground', 'chosen'],
  ['muted-foreground', 'muted'],
  ['secondary-foreground', 'secondary'],
  ['primary-foreground', 'primary'],
  ['primary', 'background'],
  ['ink', 'background'],
  ['destructive', 'background'],
  ['attention', 'background'],
  ['attention', 'accent'],
  ['attention', 'attention-back'],
  ['success', 'success-back'],
])('keeps %s readable on %s', (text, back) => {
  expect(contrast(colour(text), colour(back))).toBeGreaterThanOrEqual(4.5)
})

test.each([
  ['input', 'background'],
  ['input', 'accent'],
  ['ring', 'background'],
  ['ring', 'chosen'],
  ['primary', 'rest'],
])('keeps %s visible on %s', (part, back) => {
  expect(contrast(colour(part), colour(back))).toBeGreaterThanOrEqual(3)
})

test.each(['window', 'panel'])('keeps the ink and the focus readable all along the %s', (name) => {
  for (const back of along(name)) {
    expect(contrast(colour('ink'), back), back).toBeGreaterThanOrEqual(4.5)
    expect(contrast(colour('ring'), back), back).toBeGreaterThanOrEqual(3)
    // The chosen entry of the menu, white at 62 %, is lighter than the gradient behind it.
    expect(contrast(colour('ink'), mix(back, '#ffffff', 0.62)), back).toBeGreaterThanOrEqual(4.5)
  }
})
