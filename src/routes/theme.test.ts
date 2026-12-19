// The theme's colours, checked where axe cannot see them: every text pair of the palette, used on a screen or not,
// and selected text, which axe never looks at. Runs against the app's real styles (src/test/setup.ts).
import { expect, test } from 'vitest'

// WCAG 2.2 relative luminance and contrast ratio: https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
function luminance(color: string) {
  const [red, green, blue] = (color.match(/\d+(\.\d+)?/gu) ?? []).slice(0, 3).map((channel) => {
    const value = Number(channel) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}
function contrast(one: string, other: string) {
  const [light, dark] = [luminance(one), luminance(other)].toSorted((first, second) => second - first)
  return (light + 0.05) / (dark + 0.05)
}
// The computed rgb() of a theme variable.
function token(name: string) {
  const probe = document.createElement('span')
  probe.style.color = `var(--${name})`
  document.body.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

const TEXT_PAIRS = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['popover-foreground', 'popover'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['accent-foreground', 'accent'],
  ['muted-foreground', 'muted'],
  ['muted-foreground', 'background'],
  ['primary', 'background'], // links
  ['primary', 'card'],
  ['destructive', 'background'], // error messages
  ['primary-foreground', 'destructive'],
  ['background', 'foreground'], // the causes wall and the step numbers
  ['accent', 'foreground'],
]

test.each(TEXT_PAIRS)('keeps --%s readable on --%s (WCAG AA, 4.5:1)', (text, background) => {
  expect(contrast(token(text), token(background))).toBeGreaterThanOrEqual(4.5)
})

test.each(['', 'bg-accent', 'bg-primary', 'bg-foreground', 'bg-card'])(
  'shows selected text readable and visible on a %s background',
  (background) => {
    const block = document.createElement('div')
    block.className = background
    block.innerHTML = '<p>Tu as donné 310,00 €.</p>'
    document.body.append(block)
    const behind = background ? getComputedStyle(block).backgroundColor : token('background')
    // Read before removing the block: a computed style of a detached element is empty.
    const { color, backgroundColor } = getComputedStyle(block.querySelector('p') ?? block, '::selection')
    block.remove()
    expect(backgroundColor).not.toBe(behind)
    expect(contrast(color, backgroundColor)).toBeGreaterThanOrEqual(4.5)
  },
)
