// The account key encrypts every receipt. It is random and never leaves the device in clear: the server only keeps it
// wrapped twice, by a key derived from the secret code and by the recovery key. Both lost = data lost.
import { base32crockford } from '@scure/base'
import sodium from 'libsodium-wrappers-sumo'
import { open, seal, UnreadableDataError } from './sealed.ts'

// Key derivation, version 1: Argon2id, 3 passes over 64 MiB (libsodium's "interactive" memory). Its "moderate"
// 256 MiB fails on low-end phones. A new version gets a new number: keys wrapped with this one must stay readable.
const KDF_V1 = { opsLimit: 3, memLimitBytes: 64 * 1024 * 1024 }

export type WrappedKeys = {
  kdfVersion: 1
  salt: Uint8Array
  bySecretCode: Uint8Array
  byRecoveryKey: Uint8Array
}

export type NewKeys = { accountKey: Uint8Array; recoveryKey: string; wrapped: WrappedKeys }

async function deriveKey(secretCode: string, salt: Uint8Array) {
  await sodium.ready
  // NFC: the same accented code typed on two devices gives the same bytes.
  const code = secretCode.normalize('NFC')
  const { opsLimit, memLimitBytes } = KDF_V1
  const algorithm = sodium.crypto_pwhash_ALG_ARGON2ID13
  return sodium.crypto_pwhash(sodium.crypto_secretbox_KEYBYTES, code, salt, opsLimit, memLimitBytes, algorithm)
}

async function wrapBySecretCode(accountKey: Uint8Array, secretCode: string) {
  await sodium.ready
  const salt = sodium.randombytes_buf(sodium.crypto_pwhash_SALTBYTES)
  return { salt, bySecretCode: await seal(await deriveKey(secretCode, salt), accountKey) }
}

// 32 random bytes as 13 groups of 4 Crockford Base32 characters: no I, L, O or U to misread.
const formatRecoveryKey = (bytes: Uint8Array) => base32crockford.encode(bytes).replace(/(.{4})(?=.)/gu, '$1-')

export async function createKeys(secretCode: string): Promise<NewKeys> {
  await sodium.ready
  const accountKey = sodium.crypto_secretbox_keygen()
  const recoveryBytes = sodium.crypto_secretbox_keygen()
  const { salt, bySecretCode } = await wrapBySecretCode(accountKey, secretCode)
  const byRecoveryKey = await seal(recoveryBytes, accountKey)
  return {
    accountKey,
    recoveryKey: formatRecoveryKey(recoveryBytes),
    wrapped: { kdfVersion: 1, salt, bySecretCode, byRecoveryKey },
  }
}

export const unlockWithSecretCode = async (wrapped: WrappedKeys, secretCode: string) =>
  open(await deriveKey(secretCode, wrapped.salt), wrapped.bySecretCode)

// Typed back from paper: case, spaces and dashes do not matter, and O, I, L read as 0, 1, 1.
export async function unlockWithRecoveryKey(wrapped: WrappedKeys, recoveryKey: string) {
  let key: Uint8Array
  try {
    key = base32crockford.decode(recoveryKey.replace(/[\s-]/gu, ''))
  } catch {
    throw new UnreadableDataError('Malformed recovery key')
  }
  return open(key, wrapped.byRecoveryKey)
}

// A forgotten secret code: once unlocked with the recovery key, the same account key is wrapped by a new code.
export async function changeSecretCode(wrapped: WrappedKeys, accountKey: Uint8Array, newSecretCode: string) {
  return { ...wrapped, ...(await wrapBySecretCode(accountKey, newSecretCode)) }
}
