import { createRawSnippet } from 'svelte'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { afterEach, expect, test, vi } from 'vitest'
import CausesWall from './CausesWall.svelte'

const SWAP_EVERY_MS = 1800
const bar = createRawSnippet(() => ({ render: () => '<a href="/">L\'État me doit</a>' }))
const shownTags = () => [...document.querySelectorAll('[aria-hidden="true"] li')].map((tag) => tag.textContent.trim())

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('gives screen readers every cause once, still, and hides the moving tags', async () => {
  await render(CausesWall, { props: { bar } })
  expect(page.getByRole('list', { name: "Ce qu'on défend" }).getByRole('listitem').elements()).toHaveLength(78)
  expect(shownTags()).toHaveLength(64)
})

test('shows the causes in a random order', async () => {
  // Decreasing keys: the shuffle reverses the list, so the last cause comes first.
  let key = 1
  vi.spyOn(Math, 'random').mockImplementation(() => (key -= 0.001))
  await render(CausesWall, { props: { bar } })
  expect(shownTags()[0]).toBe('Contre la colonisation')
})

test('draws each tag as a slightly different, slightly tilted pill', async () => {
  await render(CausesWall, { props: { bar } })
  const tags = [...document.querySelectorAll<HTMLElement>('[aria-hidden="true"] li')]
  expect(new Set(tags.map((tag) => tag.style.borderRadius)).size).toBeGreaterThan(1)
  expect(tags.every((tag) => tag.style.rotate.endsWith('deg'))).toBe(true)
})

test('swaps one tag for a waiting cause every few seconds', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  await render(CausesWall, { props: { bar } })
  const before = shownTags()
  vi.advanceTimersByTime(SWAP_EVERY_MS)
  await vi.waitFor(() => expect(shownTags().filter((cause) => !before.includes(cause))).toHaveLength(1))
})

test('stands still for people who ask for reduced motion', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
  await render(CausesWall, { props: { bar } })
  const before = shownTags()
  vi.advanceTimersByTime(SWAP_EVERY_MS * 3)
  expect(shownTags()).toEqual(before)
})

test('keeps the bar of the site still, two rows high, between tags', async () => {
  await render(CausesWall, { props: { bar } })
  const middle = page.getByRole('link', { name: "L'État me doit" }).element().closest('.gap-2.items-stretch')
  expect(middle?.querySelectorAll('[aria-hidden="true"]')).toHaveLength(4)
})
