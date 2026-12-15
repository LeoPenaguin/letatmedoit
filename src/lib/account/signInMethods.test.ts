import { expect, test, vi } from 'vitest'
import { authClient } from './client.ts'
import { loadSignInMethods } from './signInMethods.ts'

vi.mock('./client.ts', () => ({ authClient: { listAccounts: vi.fn() } }))

const accounts = (...providerIds: string[]) =>
  vi.mocked(authClient.listAccounts).mockResolvedValue({
    data: providerIds.map((providerId) => ({ providerId })),
    error: null,
  })

test('knows whether the account has a password', async () => {
  accounts('credential', 'google')
  expect(await loadSignInMethods()).toEqual({ hasPassword: true })
  accounts('google')
  expect(await loadSignInMethods()).toEqual({ hasPassword: false })
})

test('asks for the password when the accounts cannot be listed', async () => {
  vi.mocked(authClient.listAccounts).mockResolvedValue({ data: null, error: { status: 401 } })
  expect(await loadSignInMethods()).toEqual({ hasPassword: true })
})
