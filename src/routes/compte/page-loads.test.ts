import { expect, test } from 'vitest'
import { loadSignInMethods } from '#lib/account/signInMethods.ts'
import { loadWrappedKeys } from '#lib/account/signedIn.ts'
import { load as accountLoad } from './+page.ts'
import { load as recoveryKeyLoad } from './cle-de-secours/+page.ts'
import { load as secretCodeLoad } from './code-secret/+page.ts'
import { load as deleteLoad } from './supprimer/+page.ts'

test('loads the wrapped keys of the signed-in person on both secret code screens', () => {
  expect(secretCodeLoad).toBe(loadWrappedKeys)
  expect(recoveryKeyLoad).toBe(loadWrappedKeys)
})

test('loads the sign-in methods on the account and deletion screens', () => {
  expect(accountLoad).toBe(loadSignInMethods)
  expect(deleteLoad).toBe(loadSignInMethods)
})
