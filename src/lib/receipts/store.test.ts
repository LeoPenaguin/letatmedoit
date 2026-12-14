import { clear, createStore } from 'idb-keyval'
import { beforeEach, expect, test } from 'vitest'
import {
  clearPendingDeletion,
  deleteReceipt,
  forgetReceipt,
  getReceipt,
  listDeclaredYears,
  listPendingDeletions,
  listReceipts,
  markDeclared,
  saveReceipt,
  toStoredFile,
  type Receipt,
} from './store.ts'

const receipt: Receipt = {
  id: 'a',
  organization: 'Restos du cœur',
  kind: 'personsInNeed',
  amountCents: 5000,
  date: '2026-03-01',
}

beforeEach(() => clear(createStore('letatmedoit', 'local')))

test('keeps a receipt and its file on the device', async () => {
  const file = await toStoredFile(new File(['%PDF'], 'recu.pdf', { type: 'application/pdf' }))
  await saveReceipt({ ...receipt, file })
  const [saved] = await listReceipts()
  expect(saved).toMatchObject({ ...receipt, file: { name: 'recu.pdf', type: 'application/pdf' } })
  expect(new TextDecoder().decode(saved.file!.bytes)).toBe('%PDF')
})

test('finds, replaces and deletes a receipt by its id', async () => {
  await saveReceipt(receipt)
  await saveReceipt({ ...receipt, amountCents: 6000 })
  expect(await getReceipt('a')).toEqual({ ...receipt, amountCents: 6000 })
  await deleteReceipt('a')
  expect(await getReceipt('a')).toBeUndefined()
  expect(await listReceipts()).toEqual([])
})

test('lists only receipts, not the declared years', async () => {
  await saveReceipt(receipt)
  await markDeclared(2025)
  expect(await listReceipts()).toEqual([receipt])
})

test('remembers each declared year once', async () => {
  expect(await listDeclaredYears()).toEqual([])
  await markDeclared(2025)
  await markDeclared(2025)
  await markDeclared(2024)
  expect(await listDeclaredYears()).toEqual([2025, 2024])
})

test('remembers the receipts deleted here until the other devices hear of it, not those deleted elsewhere', async () => {
  await saveReceipt(receipt)
  await saveReceipt({ ...receipt, id: 'b' })
  await deleteReceipt('a')
  await forgetReceipt('b')
  expect(await listReceipts()).toEqual([])
  expect(await listPendingDeletions()).toEqual(['a'])
  await clearPendingDeletion('a')
  expect(await listPendingDeletions()).toEqual([])
})
