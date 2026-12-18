import { clear, createStore } from 'idb-keyval'
import sodium from 'libsodium-wrappers-sumo'
import { beforeEach, expect, test, vi } from 'vitest'
import { open, seal } from '#lib/crypto/sealed.ts'
import {
  deleteReceipt,
  listDeclaredYears,
  listPendingDeletions,
  listReceipts,
  markDeclared,
  unmarkDeclared,
  saveReceipt,
  type Receipt,
} from '#lib/receipts/store.ts'
import { decodeReceipt, decodeYears, encodeReceipt, encodeYears } from './payload.ts'
import type { SyncedItem } from './remote.ts'
import { sync } from './sync.ts'

// A server in memory, with its own clock: what the sync routes would keep.
const server = vi.hoisted(() => ({
  items: new Map<string, { deleted: boolean; updatedAt: string; sealed?: Uint8Array }>(),
  clock: 0,
}))
const tick = () => new Date(Date.UTC(2026, 11, 14, 12, 0, ++server.clock)).toISOString()

vi.mock('./remote.ts', () => ({
  listRemoteItems: (): Promise<SyncedItem[]> =>
    Promise.resolve([...server.items].map(([id, { deleted, updatedAt }]) => ({ id, deleted, updatedAt }))),
  downloadItem: (id: string) => Promise.resolve(server.items.get(id)?.sealed),
  uploadItem: (id: string, sealed: Uint8Array) => {
    const updatedAt = tick()
    server.items.set(id, { deleted: false, updatedAt, sealed })
    return Promise.resolve(updatedAt)
  },
  deleteRemoteItem: (id: string) => {
    server.items.set(id, { deleted: true, updatedAt: tick() })
    return Promise.resolve()
  },
}))

let key: Uint8Array
const receipt = (id: string, changes: Partial<Receipt> = {}): Receipt => ({
  id,
  organization: 'Croix-Rouge',
  kind: 'generalInterest',
  amountCents: 5000,
  date: '2026-03-12',
  ...changes,
})

async function putOnServer(value: Receipt) {
  const updatedAt = tick()
  server.items.set(value.id, { deleted: false, updatedAt, sealed: await seal(key, encodeReceipt(value)) })
  return updatedAt
}

async function readFromServer(id: string) {
  const sealed = server.items.get(id)?.sealed ?? new Uint8Array()
  return decodeReceipt(await open(key, sealed))
}

beforeEach(async () => {
  await clear(createStore('letatmedoit', 'local'))
  server.items.clear()
  await sodium.ready
  key = sodium.crypto_secretbox_keygen()
})

test('sends the receipts of this device, sealed so the server cannot read them', async () => {
  await saveReceipt(receipt('a'))
  await sync(key)
  const { sealed } = server.items.get('a') ?? {}
  expect(new TextDecoder().decode(sealed)).not.toContain('Croix-Rouge')
  expect(await readFromServer('a')).toMatchObject({ organization: 'Croix-Rouge', amountCents: 5000 })
  const [local] = await listReceipts()
  expect(local.updatedAt).toBe(server.items.get('a')?.updatedAt)
})

test('brings the receipts of the other devices here', async () => {
  const updatedAt = await putOnServer(receipt('b', { organization: 'WWF' }))
  await sync(key)
  expect(await listReceipts()).toEqual([{ ...receipt('b', { organization: 'WWF' }), updatedAt }])
})

test('keeps the most recent copy of a receipt changed on two devices', async () => {
  await saveReceipt({ ...receipt('a', { amountCents: 1000 }), updatedAt: '2026-01-01T00:00:00.000Z' })
  await putOnServer(receipt('a', { amountCents: 2000 }))
  await saveReceipt({ ...receipt('c', { amountCents: 3000 }), updatedAt: '2027-01-01T00:00:00.000Z' })
  await putOnServer(receipt('c', { amountCents: 4000 }))
  await sync(key)
  const local = new Map((await listReceipts()).map((value) => [value.id, value.amountCents]))
  expect(local).toEqual(
    new Map([
      ['a', 2000],
      ['c', 3000],
    ]),
  )
  expect((await readFromServer('c')).amountCents).toBe(3000)
})

test('sends nothing again once both sides agree', async () => {
  await saveReceipt(receipt('a'))
  await sync(key)
  const { updatedAt } = server.items.get('a') ?? {}
  await sync(key)
  expect(server.items.get('a')?.updatedAt).toBe(updatedAt)
})

test('sends a receipt saved before its dates existed', async () => {
  await saveReceipt(receipt('old'))
  await sync(key)
  expect(server.items.has('old')).toBe(true)
})

test('tells the server about the receipts deleted here', async () => {
  await saveReceipt(receipt('a'))
  await sync(key)
  await deleteReceipt('a')
  await sync(key)
  expect(server.items.get('a')?.deleted).toBe(true)
  expect(await listPendingDeletions()).toEqual([])
})

test('deletes here the receipts deleted on another device', async () => {
  await saveReceipt({ ...receipt('a'), updatedAt: '2026-01-01T00:00:00.000Z' })
  server.items.set('a', { deleted: true, updatedAt: tick() })
  await sync(key)
  expect(await listReceipts()).toEqual([])
})

test('keeps and sends again a receipt changed here after its deletion elsewhere', async () => {
  server.items.set('a', { deleted: true, updatedAt: tick() })
  await saveReceipt({ ...receipt('a'), updatedAt: '2027-01-01T00:00:00.000Z' })
  await sync(key)
  expect(server.items.get('a')?.deleted).toBe(false)
  expect(await listReceipts()).toHaveLength(1)
})

test('merges the declared years of every device', async () => {
  await markDeclared(2024)
  server.items.set('declared-years', {
    deleted: false,
    updatedAt: tick(),
    sealed: await seal(key, encodeYears([2025])),
  })
  await sync(key)
  expect((await listDeclaredYears()).toSorted()).toEqual([2024, 2025])
  const sealed = server.items.get('declared-years')?.sealed ?? new Uint8Array()
  expect(decodeYears(await open(key, sealed))).toEqual([2024, 2025])
})

test('sends no declared years when there are none, and leaves them when both sides agree', async () => {
  await sync(key)
  expect(server.items.has('declared-years')).toBe(false)
  server.items.set('declared-years', {
    deleted: false,
    updatedAt: '2026-01-01T00:00:00.000Z',
    sealed: await seal(key, encodeYears([2025])),
  })
  await sync(key)
  expect(server.items.get('declared-years')?.updatedAt).toBe('2026-01-01T00:00:00.000Z')
})

test('undoes here a year undone on another device', async () => {
  await markDeclared(2024)
  await markDeclared(2025)
  server.items.set('declared-years', {
    deleted: false,
    updatedAt: tick(),
    sealed: await seal(key, encodeYears([2024, 2025])),
  })
  await sync(key)
  server.items.set('declared-years', {
    deleted: false,
    updatedAt: tick(),
    sealed: await seal(key, encodeYears([2024])),
  })
  await sync(key)
  expect(await listDeclaredYears()).toEqual([2024])
})

test('sends a year undone here, even when the server still has it', async () => {
  server.items.set('declared-years', {
    deleted: false,
    updatedAt: tick(),
    sealed: await seal(key, encodeYears([2024, 2025])),
  })
  await sync(key)
  await unmarkDeclared(2025)
  await sync(key)
  const sealed = server.items.get('declared-years')?.sealed ?? new Uint8Array()
  expect(decodeYears(await open(key, sealed))).toEqual([2024])
  expect(await listDeclaredYears()).toEqual([2024])
})
