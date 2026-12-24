import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

// Run after `vite build` (see the test script): the page as a visitor gets it.
const BUILD = new URL('../build/', import.meta.url).pathname

const files = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(folder, entry.name)) : [join(folder, entry.name)],
  )

test('loads nothing from another site: no script, style, font, picture or frame', () => {
  const html = readFileSync(join(BUILD, 'index.html'), 'utf8')
  const loaded = [...html.matchAll(/<(?:script|img|iframe|source|link)\b[^>]*\b(?:src|href)="([^"]+)"/giu)]
    .filter(([tag]) => !/rel="(?:canonical|alternate)"/u.test(tag))
    .map(([, url]) => url)
  expect(loaded.filter((url) => /^(?:https?:)?\/\//u.test(url))).toEqual([])
  const css = files(BUILD)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n')
  expect(css.match(/url\(\s*["']?(?:https?:)?\/\/[^)]*\)|@import\s+["']?(?:url\()?\s*["']?https?:/giu)).toBeNull()
  expect(css).toMatch(/figtree/iu) // the font is packed with the site
})

test('reads without JavaScript: the text, the answers and the example are in the HTML', () => {
  const html = readFileSync(join(BUILD, 'index.html'), 'utf8')
  for (const text of [
    "N'en oublie aucun.",
    'Exemple fictif',
    'Tu choisis où vont tes reçus',
    'Tes questions',
    'Pas encore fixé',
  ]) {
    expect(html).toContain(text)
  }
  expect(html).not.toMatch(/30 reçus|10 € par an/u) // H2 stays off the site until it is validated
})

test('has the metadata search engines need, and a robots.txt', () => {
  const html = readFileSync(join(BUILD, 'index.html'), 'utf8')
  expect(html).toMatch(/<html lang="fr">/u)
  expect(html).toMatch(/<meta name="description"/u)
  expect(JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/su.exec(html)?.[1] ?? '{}')).toMatchObject({
    '@type': 'SoftwareApplication',
  })
  expect(readFileSync(join(BUILD, 'robots.txt'), 'utf8')).toContain('User-agent: *')
})
