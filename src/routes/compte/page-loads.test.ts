import { expect, test } from 'vitest'
import { loadWrappedKeys } from '#lib/account/signedIn.ts'
import { load as recoveryKeyLoad } from './cle-de-secours/+page.ts'
import { load as secretCodeLoad } from './code-secret/+page.ts'

test('loads the wrapped keys of the signed-in person on both secret code screens', () => {
  expect(secretCodeLoad).toBe(loadWrappedKeys)
  expect(recoveryKeyLoad).toBe(loadWrappedKeys)
})
