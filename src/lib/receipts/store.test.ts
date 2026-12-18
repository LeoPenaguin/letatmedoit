import { clear, createStore } from 'idb-keyval'
import { beforeEach, expect, test } from 'vitest'
import {
  clearPendingDeletion,
  deleteDraft,
  deleteReceipt,
  forgetReceipt,
  getDraft,
  getReceipt,
  listDeclaredYears,
  listDrafts,
  listPendingDeletions,
  listPendingYears,
  clearPendingYears,
  unmarkDeclared,
  listReceipts,
  markDeclared,
  saveDraft,
  saveReceipt,
  toStoredFile,
  type Draft,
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

const draft = (id: string, createdAt: string): Draft => ({
  id,
  fields: { amountCents: 2000 },
  file: { name: `${id}.pdf`, type: 'application/pdf', bytes: new ArrayBuffer(4) },
  createdAt,
})

test('keeps drafts apart from the receipts, oldest first', async () => {
  await saveDraft(draft('late', '2026-12-18T10:00:01Z'))
  await saveDraft(draft('early', '2026-12-18T10:00:00Z'))
  await saveReceipt(receipt)
  expect((await listDrafts()).map(({ id }) => id)).toEqual(['early', 'late'])
  expect(await listReceipts()).toEqual([receipt])
})

test('finds and deletes a draft by its id', async () => {
  await saveDraft(draft('d1', '2026-12-18T10:00:00Z'))
  expect(await getDraft('d1')).toMatchObject({ fields: { amountCents: 2000 } })
  await deleteDraft('d1')
  expect(await getDraft('d1')).toBeUndefined()
})

test('undoes a declared year, and remembers both changes until the next sync', async () => {
  await markDeclared(2024)
  await markDeclared(2025)
  await unmarkDeclared(2025)
  expect(await listDeclaredYears()).toEqual([2024])
  expect(await listPendingYears()).toEqual({ declared: [2024], undeclared: [2025] })
  await markDeclared(2025)
  expect(await listPendingYears()).toEqual({ declared: [2024, 2025], undeclared: [] })
  await clearPendingYears()
  expect(await listPendingYears()).toEqual({ declared: [], undeclared: [] })
})

test('forgets that a year was declared once its last receipt is deleted', async () => {
  await saveReceipt(receipt)
  await saveReceipt({ ...receipt, id: 'b' })
  await markDeclared(2026)
  await deleteReceipt('a')
  expect(await listDeclaredYears()).toEqual([2026])
  await deleteReceipt('b')
  expect(await listDeclaredYears()).toEqual([])
  await deleteReceipt('missing')
  expect(await listPendingDeletions()).toEqual(['a', 'b', 'missing'])
})
