import { createRawSnippet } from 'svelte'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test } from 'vitest'
import Layout from './+layout.svelte'

test('renders the page inside the layout', async () => {
  const children = createRawSnippet(() => ({ render: () => '<p>Page content</p>' }))
  await render(Layout, { props: { children, data: {}, params: {} } })
  await expect.element(page.getByText('Page content')).toBeVisible()
})

test('offers the source code of the app, as the AGPL asks', async () => {
  const children = createRawSnippet(() => ({ render: () => '<p>Page content</p>' }))
  await render(Layout, { props: { children, data: {}, params: {} } })
  await expect
    .element(page.getByRole('contentinfo').getByRole('link', { name: 'lis son code source' }))
    .toHaveAttribute('href', 'https://github.com/LeoPenaguin/letatmedoit')
})
