import { expect, test } from 'vitest'
import { getAccountKey, setAccountKey } from './accountKey.ts'

test('keeps the unlocked account key in memory, until forgotten', () => {
  expect(getAccountKey()).toBeUndefined()
  const key = new Uint8Array(32)
  setAccountKey(key)
  expect(getAccountKey()).toBe(key)
  setAccountKey(undefined)
  expect(getAccountKey()).toBeUndefined()
})
