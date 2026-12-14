import { expect, test } from 'vitest'
import { signedIn } from '#test/auth.ts'
import { getObject } from '#lib/server/storage/index.ts'
import { GET as list } from './+server.ts'
import { DELETE, GET, PUT } from './[id]/+server.ts'

type Handler = typeof GET
const call = (handler: Handler | typeof list, cookie: string, id = '', body?: Uint8Array) =>
  (handler as Handler)({
    request: new Request(`http://localhost:5193/api/sync/${id}`, {
      method: body ? 'PUT' : 'GET',
      headers: { cookie },
      body: body?.slice(),
    }),
    params: { id },
  } as Parameters<Handler>[0])

const sealed = new Uint8Array([1, 0, 255, 42])

test('keeps an item exactly as received, gives it back and lists it with its date', async () => {
  const { cookie } = await signedIn()
  const id = crypto.randomUUID()
  const { updatedAt } = (await (await call(PUT, cookie, id, sealed)).json()) as { updatedAt: string }
  expect(new Uint8Array(await (await call(GET, cookie, id)).arrayBuffer())).toEqual(sealed)
  expect(await (await call(list, cookie)).json()).toEqual([{ id, deleted: false, updatedAt }])
})

test('stores the item under the person, and nothing but its bytes', async () => {
  const { cookie } = await signedIn()
  const id = crypto.randomUUID()
  await call(PUT, cookie, id, sealed)
  const [{ id: listed }] = (await (await call(list, cookie)).json()) as { id: string }[]
  expect(listed).toBe(id)
  const session = await (await import('#lib/server/auth.ts')).auth.api.getSession({ headers: new Headers({ cookie }) })
  expect(await getObject(`${session?.user.id ?? ''}/${id}`)).toEqual(sealed)
})

test('deletes an item, keeping a tombstone for the other devices', async () => {
  const { cookie } = await signedIn()
  const id = crypto.randomUUID()
  await call(PUT, cookie, id, sealed)
  const response = await DELETE({
    request: new Request(`http://localhost:5193/api/sync/${id}`, { method: 'DELETE', headers: { cookie } }),
    params: { id },
  } as Parameters<Handler>[0])
  const { updatedAt } = (await response.json()) as { updatedAt: string }
  expect(await (await call(list, cookie)).json()).toEqual([{ id, deleted: true, updatedAt }])
  await expect(call(GET, cookie, id)).rejects.toMatchObject({ status: 404 })
})

test('keeps the items of each person apart', async () => {
  const first = await signedIn()
  const second = await signedIn()
  const id = crypto.randomUUID()
  await call(PUT, first.cookie, id, sealed)
  expect(await (await call(list, second.cookie)).json()).toEqual([])
  await expect(call(GET, second.cookie, id)).rejects.toMatchObject({ status: 404 })
})

test('refuses anyone not signed in, and ids that are not plain', async () => {
  await expect(call(list, '')).rejects.toMatchObject({ status: 401 })
  await expect(call(PUT, '', 'a', sealed)).rejects.toMatchObject({ status: 401 })
  const { cookie } = await signedIn()
  await expect(call(PUT, cookie, '../other', sealed)).rejects.toMatchObject({
    status: 400,
    body: { message: 'Identifiant illisible.' },
  })
})
