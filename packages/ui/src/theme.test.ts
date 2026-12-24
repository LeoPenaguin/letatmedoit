import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

const css = readFileSync(new URL('theme.css', import.meta.url), 'utf8')

const tokensOf = (selector: string) => {
  const block = css.slice(css.indexOf(`${selector} {`)).split('}')[0] ?? ''
  return new Map([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gu)].map(([, name, value]) => [name, value]))
}

// WCAG 2.2 relative luminance and contrast ratio.
const channel = (hex: string, start: number) => {
  const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255
  return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}
const luminance = (hex: string) => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5)
const contrast = (first: string, second: string) => {
  const lighter = Math.max(luminance(first), luminance(second))
  const darker = Math.min(luminance(first), luminance(second))
  return (lighter + 0.05) / (darker + 0.05)
}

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
  const tokens = tokensOf(selector)
  const ratio = (first: string, second: string) => contrast(tokens.get(first) ?? '', tokens.get(second) ?? '')

  test.each(TEXT)('keeps %s readable on %s', (text, back) => {
    expect(ratio(text, back)).toBeGreaterThanOrEqual(4.5)
  })

  test.each(PARTS)('keeps %s visible on %s', (part, back) => {
    expect(ratio(part, back)).toBeGreaterThanOrEqual(3)
  })
})
