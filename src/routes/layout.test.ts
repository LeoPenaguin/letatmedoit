import { createRawSnippet } from 'svelte'
import { readable } from 'svelte/store'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import { authClient } from '#lib/account/client.ts'
import Layout from './+layout.svelte'

vi.mock('#lib/account/client.ts', () => ({ authClient: { useSession: vi.fn() } }))
const route = vi.hoisted(() => ({ url: new URL('http://localhost/compte') }))
vi.mock('$app/state', () => ({ page: route }))

type Session = { data: { user: { email: string } } | null; isPending: boolean }
const children = createRawSnippet(() => ({ render: () => '<p>Page content</p>' }))

async function renderWith(session: Session) {
  vi.mocked(authClient.useSession).mockReturnValue(readable(session) as never)
  await render(Layout, { props: { children, data: {}, params: {} } })
}

test('renders the page inside the layout, under a bar leading home', async () => {
  await renderWith({ data: null, isPending: false })
  await expect.element(page.getByText('Page content')).toBeVisible()
  await expect.element(page.getByRole('link', { name: "L'État me doit" })).toHaveAttribute('href', '/')
})

test('offers to sign in to anyone not signed in', async () => {
  await renderWith({ data: null, isPending: false })
  await expect.element(page.getByRole('link', { name: 'Me connecter' })).toHaveAttribute('href', '/compte/connexion')
})

test('shows who is signed in, leading to the account', async () => {
  await renderWith({ data: { user: { email: 'camille@example.org' } }, isPending: false })
  await expect
    .element(page.getByRole('link', { name: 'Mon compte : camille@example.org' }))
    .toHaveAttribute('href', '/compte')
})

test('shows nothing on the right while the session is loading', async () => {
  await renderWith({ data: null, isPending: true })
  await expect.element(page.getByRole('link', { name: 'Me connecter' })).not.toBeInTheDocument()
})

test('offers the source code of the app, as the AGPL asks', async () => {
  await renderWith({ data: null, isPending: false })
  await expect
    .element(page.getByRole('contentinfo').getByRole('link', { name: 'lis son code source' }))
    .toHaveAttribute('href', 'https://github.com/LeoPenaguin/letatmedoit')
})

test('puts the causes wall behind the header of the home screen only', async () => {
  await renderWith({ data: null, isPending: false })
  await expect.element(page.getByRole('list', { name: "Ce qu'on défend" })).not.toBeInTheDocument()
  route.url = new URL('http://localhost/')
  await renderWith({ data: null, isPending: false })
  await expect.element(page.getByRole('list', { name: "Ce qu'on défend" })).toBeInTheDocument()
  route.url = new URL('http://localhost/compte')
})
