import { expect, test, vi } from 'vitest'
import { authClient } from './client.ts'
import { fetchWrappedKeys } from './keys.ts'
import { loadAccount, loadWrappedKeys, signedInEmail } from './signedIn.ts'

vi.mock('./client.ts', () => ({ authClient: { getSession: vi.fn(), listAccounts: vi.fn() } }))
vi.mock('./keys.ts', () => ({ fetchWrappedKeys: vi.fn() }))

const signedIn = (email = 'camille@example.org') =>
  vi.mocked(authClient.getSession).mockResolvedValue({ data: { user: { email } }, error: null })
const signedOut = () => vi.mocked(authClient.getSession).mockResolvedValue({ data: null, error: null })
const accounts = (...providerIds: string[]) =>
  vi.mocked(authClient.listAccounts).mockResolvedValue({
    data: providerIds.map((providerId) => ({ providerId })),
    error: null,
  })

test('gives the mail of the signed-in person, or nothing', async () => {
  signedIn()
  expect(await signedInEmail()).toBe('camille@example.org')
  signedOut()
  expect(await signedInEmail()).toBeUndefined()
})

test('sends anyone not signed in to the sign-in screen', async () => {
  signedOut()
  await expect(loadWrappedKeys({ fetch })).rejects.toMatchObject({ status: 307, location: '/compte/connexion' })
  await expect(loadAccount()).rejects.toMatchObject({ status: 307, location: '/compte/connexion' })
})

test('loads the wrapped keys of the signed-in person', async () => {
  signedIn()
  vi.mocked(fetchWrappedKeys).mockResolvedValue(undefined)
  expect(await loadWrappedKeys({ fetch })).toEqual({ wrapped: undefined })
  expect(fetchWrappedKeys).toHaveBeenCalledWith(fetch)
})

test('loads the mail of the account, and whether it has a password', async () => {
  signedIn()
  accounts('credential', 'google')
  expect(await loadAccount()).toEqual({ email: 'camille@example.org', hasPassword: true })
  accounts('google')
  expect(await loadAccount()).toEqual({ email: 'camille@example.org', hasPassword: false })
})

test('asks for the password when the accounts cannot be listed', async () => {
  signedIn()
  vi.mocked(authClient.listAccounts).mockResolvedValue({ data: null, error: { status: 500 } })
  expect(await loadAccount()).toMatchObject({ hasPassword: true })
})
