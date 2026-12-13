import { clear, createStore } from 'idb-keyval'
import { beforeEach, expect, test } from 'vitest'
import { saveReceipt, type Receipt } from '#lib/receipts/store.ts'
import { load } from './+page.ts'

const receipt: Receipt = {
  id: 'r1',
  organization: 'Asso',
  kind: 'generalInterest',
  amountCents: 100,
  date: '2026-01-02',
}
const loadFor = (id: string) => load({ params: { id } } as Parameters<typeof load>[0])

beforeEach(() => clear(createStore('letatmedoit', 'local')))

test('loads the receipt kept on the device', async () => {
  await saveReceipt(receipt)
  expect(await loadFor('r1')).toEqual({ receipt })
})

test('answers "not found" for a receipt that does not exist', async () => {
  await expect(loadFor('missing')).rejects.toMatchObject({
    status: 404,
    body: { message: "Ce reçu n'existe pas ou a été supprimé." },
  })
})
