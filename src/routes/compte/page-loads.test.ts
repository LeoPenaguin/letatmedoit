import { expect, test } from 'vitest'
import { loadAccount, loadWrappedKeys } from '#lib/account/signedIn.ts'
import { load as accountLoad } from './+page.ts'
import { load as recoveryKeyLoad } from './cle-de-secours/+page.ts'
import { load as secretCodeLoad } from './code-secret/+page.ts'
import { load as mailLoad } from './mail/+page.ts'
import { load as passwordLoad } from './mot-de-passe/+page.ts'
import { load as deleteLoad } from './supprimer/+page.ts'

test('loads the wrapped keys of the signed-in person on both secret code screens', () => {
  expect(secretCodeLoad).toBe(loadWrappedKeys)
  expect(recoveryKeyLoad).toBe(loadWrappedKeys)
})

test('loads the signed-in account on every account screen', () => {
  for (const load of [accountLoad, mailLoad, passwordLoad, deleteLoad]) expect(load).toBe(loadAccount)
})
