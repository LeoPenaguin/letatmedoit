import { clear, createStore } from 'idb-keyval'
import { beforeEach, expect, test, vi } from 'vitest'
import { markDeclared, saveReceipt, type Receipt } from '#lib/receipts/store.ts'
import { load } from './+page.ts'

const receipt: Receipt = {
  id: 'r1',
  organization: 'Asso',
  kind: 'generalInterest',
  amountCents: 10_000,
  date: '2025-03-02',
}
const loadFor = (taxYear: string) => load({ params: { taxYear } } as Parameters<typeof load>[0])

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 15), toFake: ['Date'] })
  await clear(createStore('letatmedoit', 'local'))
  await saveReceipt(receipt)
  return () => vi.useRealTimers()
})

test('loads the recap of a year to claim', async () => {
  expect(await loadFor('2025')).toMatchObject({
    recap: { taxYear: 2025, status: 'claimable' },
    result: { boxes: [{ box: '7UF', amountCents: 10_000 }] },
  })
})

test.each([
  ['a year without receipt', '2024'],
  ['a year still going on', '2026'],
])('answers "not found" for %s', async (_, taxYear) => {
  await saveReceipt({ ...receipt, id: 'r2', date: '2026-01-02' })
  await expect(loadFor(taxYear)).rejects.toMatchObject({
    status: 404,
    body: { message: 'Rien à déclarer pour cette année.' },
  })
})

test('answers "not found" for a year already declared', async () => {
  await markDeclared(2025)
  await expect(loadFor('2025')).rejects.toMatchObject({ status: 404 })
})
