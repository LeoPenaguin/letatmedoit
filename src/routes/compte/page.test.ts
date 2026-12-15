import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import { goto } from '$app/navigation'
import { authClientMock } from '#test/authClient.ts'
import { getAccountKey, setAccountKey } from '#lib/sync/accountKey.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ goto: vi.fn() }))
vi.mock('#lib/account/client.ts', () => ({ authClient: authClientMock }))

test('leads to each setting of the account, and back to the receipts', async () => {
  await render(Page, { props: { data: { email: 'camille@example.org', hasPassword: true }, params: {} } })
  await expect.element(page.getByRole('heading', { level: 1, name: 'Ton compte' })).toBeVisible()
  const links = {
    'Changer mon mail': '/compte/mail',
    'Changer mon mot de passe': '/compte/mot-de-passe',
    'Supprimer mon compte': '/compte/supprimer',
    'Retour à mes reçus': '/',
  }
  for (const [name, href] of Object.entries(links)) {
    await expect.element(page.getByRole('link', { name })).toHaveAttribute('href', href)
  }
})

test('offers no password change to an account made with Google', async () => {
  await render(Page, { props: { data: { email: 'camille@example.org', hasPassword: false }, params: {} } })
  await expect.element(page.getByRole('link', { name: 'Changer mon mail' })).toBeVisible()
  await expect.element(page.getByRole('link', { name: 'Changer mon mot de passe' })).not.toBeInTheDocument()
})

test('shows the mail of the account and how it signs in', async () => {
  await render(Page, { props: { data: { email: 'camille@example.org', hasPassword: true }, params: {} } })
  await expect.element(page.getByText('camille@example.org')).toBeVisible()
  await expect.element(page.getByText('ton mail et ton mot de passe')).toBeVisible()
})

test('says that an account made with Google signs in with Google', async () => {
  await render(Page, { props: { data: { email: 'camille@example.org', hasPassword: false }, params: {} } })
  await expect.element(page.getByText('Google', { exact: true })).toBeVisible()
})

test('signs out, forgets the account key and goes back to the receipts', async () => {
  authClientMock.signOut.mockResolvedValue(undefined)
  setAccountKey(new Uint8Array(32))
  await render(Page, { props: { data: { email: 'camille@example.org', hasPassword: true }, params: {} } })
  await page.getByRole('button', { name: 'Me déconnecter' }).click()
  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
  expect(authClientMock.signOut).toHaveBeenCalledOnce()
  expect(getAccountKey()).toBeUndefined()
})
