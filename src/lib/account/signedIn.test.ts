import { expect, test, vi } from 'vitest'
import { authClient } from './client.ts'
import { fetchWrappedKeys } from './keys.ts'
import { loadWrappedKeys } from './signedIn.ts'

vi.mock('./client.ts', () => ({ authClient: { getSession: vi.fn() } }))
vi.mock('./keys.ts', () => ({ fetchWrappedKeys: vi.fn() }))

test('sends anyone not signed in to the sign-in screen', async () => {
  vi.mocked(authClient.getSession).mockResolvedValue({ data: null, error: null })
  await expect(loadWrappedKeys({ fetch })).rejects.toMatchObject({ status: 307, location: '/compte/connexion' })
})

test('loads the wrapped keys of the signed-in person', async () => {
  vi.mocked(authClient.getSession).mockResolvedValue({ data: { user: {} }, error: null })
  vi.mocked(fetchWrappedKeys).mockResolvedValue(undefined)
  expect(await loadWrappedKeys({ fetch })).toEqual({ wrapped: undefined })
  expect(fetchWrappedKeys).toHaveBeenCalledWith(fetch)
})
