import { clear, createStore } from 'idb-keyval'
import { beforeEach, expect, test, vi } from 'vitest'
import { markDeclared, saveReceipt, type Receipt } from '#lib/receipts/store.ts'
import { load } from './+page.ts'

vi.mock('#lib/account/signedIn.ts', () => ({ signedInEmail: () => Promise.resolve('camille@example.org') }))

const receipt: Receipt = {
  id: 'a',
  organization: 'Asso',
  kind: 'generalInterest',
  amountCents: 100,
  date: '2026-01-02',
}

beforeEach(() => clear(createStore('letatmedoit', 'local')))

test('loads the receipts and declared years kept on the device, and who is signed in', async () => {
  await saveReceipt(receipt)
  await markDeclared(2025)
  expect(await load({} as Parameters<typeof load>[0])).toEqual({
    receipts: [receipt],
    declaredYears: [2025],
    email: 'camille@example.org',
  })
})
