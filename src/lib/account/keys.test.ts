import { afterEach, expect, test, vi } from 'vitest'
import type { WrappedKeys } from '#lib/crypto/keys.ts'
import { fetchWrappedKeys, storeWrappedKeys } from './keys.ts'

const wrapped: WrappedKeys = {
  kdfVersion: 1,
  salt: new Uint8Array([1, 2]),
  bySecretCode: new Uint8Array([3]),
  byRecoveryKey: new Uint8Array([4]),
}
const body = { kdfVersion: 1, salt: 'AQI=', bySecretCode: 'Aw==', byRecoveryKey: 'BA==' }

const answer = (response: Response) => vi.spyOn(window, 'fetch').mockResolvedValue(response)

afterEach(() => {
  vi.restoreAllMocks()
})

test('fetches the wrapped keys and decodes them', async () => {
  answer(Response.json(body))
  expect(await fetchWrappedKeys()).toEqual(wrapped)
})

test('has no keys before a secret code is chosen', async () => {
  answer(new Response(null, { status: 404 }))
  expect(await fetchWrappedKeys()).toBeUndefined()
})

test('fails when the keys cannot be fetched', async () => {
  answer(new Response(null, { status: 500 }))
  await expect(fetchWrappedKeys()).rejects.toThrow('Keys not fetched: 500')
})

test('sends the wrapped keys as Base64, and fails when the server refuses them', async () => {
  const fetch = answer(new Response(null, { status: 204 }))
  await storeWrappedKeys(wrapped)
  expect(fetch).toHaveBeenCalledWith('/api/keys', { method: 'PUT', body: JSON.stringify(body) })
  answer(new Response(null, { status: 400 }))
  await expect(storeWrappedKeys(wrapped)).rejects.toThrow('Keys not stored: 400')
})
