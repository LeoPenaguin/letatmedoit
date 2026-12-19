import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test } from 'vitest'
import FileCard from './FileCard.svelte'

const props = { href: '/recu/r1', title: 'Restos du cœur', detail: 'Don du 12 novembre 2026', aside: '150,00 €' }

test('opens what it shows, named after its title', async () => {
  await render(FileCard, { props })
  await expect.element(page.getByRole('link', { name: 'Restos du cœur' })).toHaveAttribute('href', '/recu/r1')
  await expect.element(page.getByRole('heading', { level: 3, name: 'Restos du cœur' })).toBeVisible()
  await expect.element(page.getByText('Don du 12 novembre 2026')).toBeVisible()
  await expect.element(page.getByText('150,00 €')).toBeVisible()
})

test('draws a draft in dashes, and greys out an archived sheet', async () => {
  await render(FileCard, { props: { ...props, dashed: true, muted: true } })
  const sheet = page.getByRole('article').element().firstElementChild
  expect(sheet?.className).toContain('repeating-linear-gradient')
  expect(sheet?.firstElementChild).toHaveClass('text-muted-foreground')
})
