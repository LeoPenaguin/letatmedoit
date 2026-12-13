import { base64 } from '@scure/base'
import { expect, test } from 'vitest'
import { signedIn } from '#test/auth.ts'
import { GET, PUT } from './+server.ts'

const keys = (fill: number) => ({
  kdfVersion: 1,
  salt: base64.encode(new Uint8Array(16).fill(fill)),
  bySecretCode: base64.encode(new Uint8Array(73).fill(fill)),
  byRecoveryKey: base64.encode(new Uint8Array(73).fill(fill + 1)),
})

const call = (handler: typeof GET, cookie: string, body?: unknown) =>
  handler({
    request: new Request('http://localhost:5193/api/keys', {
      method: body === undefined ? 'GET' : 'PUT',
      headers: { cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  } as Parameters<typeof GET>[0])

test('keeps the wrapped keys of the signed-in person, and gives them back', async () => {
  const { cookie } = await signedIn()
  expect((await call(PUT, cookie, keys(1))).status).toBe(204)
  expect(await (await call(GET, cookie)).json()).toEqual(keys(1))
})

test('replaces the wrapped keys after a new secret code', async () => {
  const { cookie } = await signedIn()
  await call(PUT, cookie, keys(1))
  await call(PUT, cookie, keys(5))
  expect(await (await call(GET, cookie)).json()).toEqual(keys(5))
})

test('answers "not found" before a secret code is chosen', async () => {
  const { cookie } = await signedIn()
  await expect(call(GET, cookie)).rejects.toMatchObject({ status: 404 })
})

test('keeps the keys of each person apart', async () => {
  const first = await signedIn()
  const second = await signedIn()
  await call(PUT, first.cookie, keys(1))
  await expect(call(GET, second.cookie)).rejects.toMatchObject({ status: 404 })
})

test('refuses anyone not signed in', async () => {
  await expect(call(GET, '')).rejects.toMatchObject({ status: 401, body: { message: 'Connecte-toi pour continuer.' } })
  await expect(call(PUT, '', keys(1))).rejects.toMatchObject({ status: 401 })
})

test('refuses anything that is not wrapped keys of version 1', async () => {
  const { cookie } = await signedIn()
  for (const body of [
    'not json',
    null,
    { ...keys(1), kdfVersion: 2 },
    { ...keys(1), salt: 42 },
    { ...keys(1), salt: base64.encode(new Uint8Array(8)) },
  ]) {
    await expect(call(PUT, cookie, body)).rejects.toMatchObject({ status: 400, body: { message: 'Clés illisibles.' } })
  }
})

test('refuses a body that is not JSON', async () => {
  const { cookie } = await signedIn()
  const request = new Request('http://localhost:5193/api/keys', { method: 'PUT', headers: { cookie }, body: '{' })
  await expect(PUT({ request } as Parameters<typeof PUT>[0])).rejects.toMatchObject({ status: 400 })
})
