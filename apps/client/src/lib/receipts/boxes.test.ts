import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import { summarizeYears } from '@letatmedoit/core/tax/years.ts'
import { expect, test } from 'vitest'
import { boxesToFill, provisionalSources, rulesState, toCopy } from './boxes.ts'

const gift = (id: string, date: string, kind: Receipt['kind'], amountCents: number): Receipt => ({
  id,
  organization: 'Association',
  amountCents,
  date,
  kind,
  kindToConfirm: false,
  european: false,
})

// In 2025, 7UF holds the 66 % gifts and 7UD the 75 % ones: 120,40 € and 50 € are written 170 €.
const [year2025] = summarizeYears(
  [
    gift('a', '2025-02-01', 'generalInterest', 12_040),
    gift('b', '2025-06-01', 'generalInterest', 5_000),
    gift('c', '2025-09-01', 'personsInNeed', 30_000),
  ],
  '2026-05-01',
  new Set(),
)

test('gives each box its amount, in whole euros, and the rule behind it', () => {
  const boxes = boxesToFill(year2025)
  expect(boxes.map(({ box, amountCents }) => [box, amountCents])).toEqual([
    ['7UD', 30_000],
    ['7UF', 17_000],
  ])
  expect(boxes.map(({ receipts }) => receipts.map(({ id }) => id))).toEqual([['c'], ['b', 'a']])
  expect(boxes.every(({ schemes }) => schemes.length === 1)).toBe(true)
  expect(toCopy(17_000)).toBe('170')
})

test('flags provisional rules, and nothing for a confirmed year', () => {
  expect(provisionalSources(year2025)).toEqual([])
  const [year2026] = summarizeYears([gift('d', '2026-03-01', 'generalInterest', 1000)], '2026-12-24', new Set())
  expect(provisionalSources(year2026).length).toBeGreaterThan(0)
})

test('has nothing to fill for a year without rules', () => {
  const [old] = summarizeYears([gift('e', '2019-03-01', 'generalInterest', 1000)], '2026-12-24', new Set())
  expect(boxesToFill(old)).toEqual([])
  expect(provisionalSources(old)).toEqual([])
})

test('tells final rules from provisional ones, with their checking day', async () => {
  const { rulesFor } = await import('@letatmedoit/core/tax/rules/index.ts')
  expect(rulesState(rulesFor(2025)!)).toEqual({ provisional: false, checkedOn: '2026-12-24' })
  expect(rulesState(rulesFor(2026)!).provisional).toBe(true)
})
