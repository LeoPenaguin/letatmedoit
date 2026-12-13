import sodium from 'libsodium-wrappers-sumo'
import { expect, test } from 'vitest'
import { open, seal, UnreadableDataError } from './sealed.ts'

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes)
const bytes = (value: string) => new TextEncoder().encode(value)

async function newKey() {
  await sodium.ready
  return sodium.crypto_secretbox_keygen()
}

test('opens what it sealed, and nothing of it shows in the sealed bytes', async () => {
  const key = await newKey()
  const sealed = await seal(key, bytes('Croix-Rouge, 50,00 €'))
  expect(text(sealed)).not.toContain('Croix-Rouge')
  expect(text(await open(key, sealed))).toBe('Croix-Rouge, 50,00 €')
})

test('never seals the same data twice the same way', async () => {
  const key = await newKey()
  expect(await seal(key, bytes('same'))).not.toEqual(await seal(key, bytes('same')))
})

test('refuses another key', async () => {
  const sealed = await seal(await newKey(), bytes('secret'))
  await expect(open(await newKey(), sealed)).rejects.toThrow(new UnreadableDataError('Wrong key or altered data'))
})

test('refuses altered data', async () => {
  const key = await newKey()
  const sealed = await seal(key, bytes('secret'))
  sealed[sealed.length - 1] ^= 1
  await expect(open(key, sealed)).rejects.toThrow(UnreadableDataError)
})

test('refuses an unknown format version', async () => {
  const key = await newKey()
  const sealed = await seal(key, bytes('secret'))
  sealed[0] = 2
  await expect(open(key, sealed)).rejects.toThrow(new UnreadableDataError('Unknown format version'))
})
