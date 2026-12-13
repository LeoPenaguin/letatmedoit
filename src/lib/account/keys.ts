// Fetches and stores the wrapped account keys on the server (src/routes/api/keys): bytes travel as Base64.
import { base64 } from '@scure/base'
import type { WrappedKeys } from '#lib/crypto/keys.ts'

export type WrappedKeysBody = { kdfVersion: 1; salt: string; bySecretCode: string; byRecoveryKey: string }

const KEYS_URL = '/api/keys'

// Undefined while no secret code has been chosen.
// fetcher: the fetch of a SvelteKit load, when called from one.
export async function fetchWrappedKeys(fetcher = fetch): Promise<WrappedKeys | undefined> {
  const response = await fetcher(KEYS_URL)
  if (response.status === 404) return undefined
  if (!response.ok) throw new Error(`Keys not fetched: ${String(response.status)}`)
  const body = (await response.json()) as WrappedKeysBody
  return {
    kdfVersion: body.kdfVersion,
    salt: base64.decode(body.salt),
    bySecretCode: base64.decode(body.bySecretCode),
    byRecoveryKey: base64.decode(body.byRecoveryKey),
  }
}

export async function storeWrappedKeys(wrapped: WrappedKeys) {
  const body: WrappedKeysBody = {
    kdfVersion: wrapped.kdfVersion,
    salt: base64.encode(wrapped.salt),
    bySecretCode: base64.encode(wrapped.bySecretCode),
    byRecoveryKey: base64.encode(wrapped.byRecoveryKey),
  }
  const response = await fetch(KEYS_URL, { method: 'PUT', body: JSON.stringify(body) })
  if (!response.ok) throw new Error(`Keys not stored: ${String(response.status)}`)
}
