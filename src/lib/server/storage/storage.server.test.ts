import { expect, test } from 'vitest'
import { deleteObject, deleteObjectsUnder, getObject, putObject } from './index.ts'

test('keeps, gives back and deletes an object', async () => {
  const key = `test/${crypto.randomUUID()}`
  await putObject(key, new Uint8Array([1, 2, 3]))
  expect(await getObject(key)).toEqual(new Uint8Array([1, 2, 3]))
  await deleteObject(key)
  await expect(getObject(key)).rejects.toThrow()
})

test('deletes every object under a prefix, and only those', async () => {
  const prefix = `test-${crypto.randomUUID()}/`
  const other = `test-${crypto.randomUUID()}/kept`
  await putObject(`${prefix}a`, new Uint8Array([1]))
  await putObject(`${prefix}b`, new Uint8Array([2]))
  await putObject(other, new Uint8Array([3]))
  await deleteObjectsUnder(prefix)
  await expect(getObject(`${prefix}a`)).rejects.toThrow()
  await expect(getObject(`${prefix}b`)).rejects.toThrow()
  expect(await getObject(other)).toEqual(new Uint8Array([3]))
  await deleteObjectsUnder(prefix) // nothing left: no error
  await deleteObject(other)
})
