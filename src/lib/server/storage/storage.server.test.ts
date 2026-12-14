import { expect, test } from 'vitest'
import { deleteObject, getObject, putObject } from './index.ts'

test('keeps, gives back and deletes an object', async () => {
  const key = `test/${crypto.randomUUID()}`
  await putObject(key, new Uint8Array([1, 2, 3]))
  expect(await getObject(key)).toEqual(new Uint8Array([1, 2, 3]))
  await deleteObject(key)
  await expect(getObject(key)).rejects.toThrow()
})
