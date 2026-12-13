import { base64 } from '@scure/base'
import { expect, test } from 'vitest'
import { changeSecretCode, createKeys, unlockWithRecoveryKey, unlockWithSecretCode, type WrappedKeys } from './keys.ts'
import { open, UnreadableDataError } from './sealed.ts'

// Argon2id over 64 MiB takes a moment in a browser.
const KDF_TIMEOUT_MS = 30_000

// Written by version 1 of the formats (key derivation and sealed data). It must open forever: data written today
// has to stay readable. Never regenerate it; a new format adds its own sample.
const SAMPLE_V1 = {
  secretCode: 'Code secret de test é',
  recoveryKey: 'QVWV-K0SG-XHMF-GNGN-PEEW-A9V0-AQMM-2FQZ-VAZ4-7TQR-Z84K-B3ZN-7XZ0',
  wrapped: {
    kdfVersion: 1,
    salt: base64.decode('rLG6R4uWue1E+Vq4Oxb8Nw=='),
    bySecretCode: base64.decode(
      'AUhGUNJzfeZ0x7EsgKAER3cBSQ8H332ntTQ2ZV93DeAosQ+5JMq7iClCSUDc+JY/MfVrig39lt1/2V03F9Mgr66YkRLJAOLsgg==',
    ),
    byRecoveryKey: base64.decode(
      'AaeDg/KIzYqFM5vYWjuvHB69AyxYURrW/1GWjvktlBnYiJrzThkouePQybCe99Z+zIhc5UxNKKuJO3Jp5diveE5MpId86qD6rw==',
    ),
  } satisfies WrappedKeys,
  data: base64.decode('AbDluc4S7OXHqv6fIX16Q/7WfWhv3gr793Q4x2v06tYDBWFYP4ulDlLpHpY0kCNO+nxBMbhWMv9gMwevYFJ+Z5Zz'),
}
const SAMPLE_TEXT = 'Reçu de test : 50,00 €'
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes)

test(
  'still reads data written with version 1, by secret code or recovery key',
  async () => {
    const bySecretCode = await unlockWithSecretCode(SAMPLE_V1.wrapped, SAMPLE_V1.secretCode)
    expect(text(await open(bySecretCode, SAMPLE_V1.data))).toBe(SAMPLE_TEXT)
    const byRecoveryKey = await unlockWithRecoveryKey(SAMPLE_V1.wrapped, SAMPLE_V1.recoveryKey)
    expect(byRecoveryKey).toEqual(bySecretCode)
  },
  KDF_TIMEOUT_MS,
)

test(
  'unlocks the same account key with the secret code or the recovery key',
  async () => {
    const { accountKey, recoveryKey, wrapped } = await createKeys('mon code secret')
    expect(await unlockWithSecretCode(wrapped, 'mon code secret')).toEqual(accountKey)
    expect(await unlockWithRecoveryKey(wrapped, recoveryKey)).toEqual(accountKey)
  },
  KDF_TIMEOUT_MS,
)

test(
  'keeps neither the secret code, the account key nor the recovery key in what the server gets',
  async () => {
    const { accountKey, recoveryKey, wrapped } = await createKeys('mon code secret')
    const stored = JSON.stringify(
      Object.values(wrapped).map((value) => (value instanceof Uint8Array ? base64.encode(value) : value)),
    )
    expect(stored).not.toContain('mon code secret')
    expect(stored).not.toContain(base64.encode(accountKey))
    expect(stored).not.toContain(recoveryKey.replaceAll('-', ''))
  },
  KDF_TIMEOUT_MS,
)

test(
  'gives a recovery key of 13 groups of 4 characters easy to copy by hand',
  async () => {
    const { recoveryKey } = await createKeys('code')
    expect(recoveryKey).toMatch(/^[\dA-HJKMNP-TV-Z]{4}(?:-[\dA-HJKMNP-TV-Z]{4}){12}$/u)
  },
  KDF_TIMEOUT_MS,
)

test(
  'reads a recovery key typed in lowercase, with spaces and O for 0',
  async () => {
    const typed = SAMPLE_V1.recoveryKey.toLowerCase().replaceAll('-', ' ').replaceAll('0', 'o')
    expect(await unlockWithRecoveryKey(SAMPLE_V1.wrapped, typed)).toHaveLength(32)
  },
  KDF_TIMEOUT_MS,
)

test(
  'refuses a wrong secret code',
  async () => {
    await expect(unlockWithSecretCode(SAMPLE_V1.wrapped, 'code secret de test é')).rejects.toThrow(UnreadableDataError)
  },
  KDF_TIMEOUT_MS,
)

test('refuses a wrong or malformed recovery key', async () => {
  await expect(unlockWithRecoveryKey(SAMPLE_V1.wrapped, SAMPLE_V1.recoveryKey.replace('QVWV', 'QVWW'))).rejects.toThrow(
    UnreadableDataError,
  )
  await expect(unlockWithRecoveryKey(SAMPLE_V1.wrapped, 'pas une clé !')).rejects.toThrow(
    new UnreadableDataError('Malformed recovery key'),
  )
})

test(
  'treats an accented secret code the same, however the device composes it',
  async () => {
    const decomposed = SAMPLE_V1.secretCode.normalize('NFD')
    expect(decomposed).not.toBe(SAMPLE_V1.secretCode)
    expect(await unlockWithSecretCode(SAMPLE_V1.wrapped, decomposed)).toHaveLength(32)
  },
  KDF_TIMEOUT_MS,
)

test(
  'replaces a forgotten secret code, keeping the account key and the recovery key',
  async () => {
    const accountKey = await unlockWithRecoveryKey(SAMPLE_V1.wrapped, SAMPLE_V1.recoveryKey)
    const wrapped = await changeSecretCode(SAMPLE_V1.wrapped, accountKey, 'nouveau code')
    expect(wrapped.salt).not.toEqual(SAMPLE_V1.wrapped.salt)
    expect(await unlockWithSecretCode(wrapped, 'nouveau code')).toEqual(accountKey)
    expect(await unlockWithRecoveryKey(wrapped, SAMPLE_V1.recoveryKey)).toEqual(accountKey)
    await expect(unlockWithSecretCode(wrapped, SAMPLE_V1.secretCode)).rejects.toThrow(UnreadableDataError)
  },
  KDF_TIMEOUT_MS,
)
