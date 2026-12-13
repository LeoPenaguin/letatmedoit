import { clear, createStore } from 'idb-keyval'
import { beforeEach, expect, test } from 'vitest'
import { markDeclared, saveReceipt, type Receipt } from '#lib/receipts/store.ts'
import { load } from './+page.ts'

const receipt: Receipt = {
  id: 'a',
  organization: 'Asso',
  kind: 'generalInterest',
  amountCents: 100,
  date: '2026-01-02',
}

beforeEach(() => clear(createStore('letatmedoit', 'local')))

test('loads the receipts and declared years kept on the device', async () => {
  await saveReceipt(receipt)
  await markDeclared(2025)
  expect(await load({} as Parameters<typeof load>[0])).toEqual({ receipts: [receipt], declaredYears: [2025] })
})
