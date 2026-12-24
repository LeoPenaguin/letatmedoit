import { expect, test } from 'vitest'
import type { Receipt } from '../receipts/receipt.ts'
import { declarationGap, declarationOf } from './declaration.ts'
import { summarizeYears } from './years.ts'

const gift = (id: string, kind: Receipt['kind'], amountCents: number): Receipt => ({
  id,
  organization: 'Association',
  amountCents,
  date: '2025-04-01',
  kind,
  kindToConfirm: false,
  european: false,
})

const yearOf = (receipts: Receipt[]) => summarizeYears(receipts, '2026-05-01', new Set())[0]

test('remembers the boxes, the reduction and the rules version', () => {
  expect(declarationOf(yearOf([gift('a', 'generalInterest', 10_000)]), '2026-05-02')).toEqual({
    taxYear: 2025,
    declaredOn: '2026-05-02',
    rulesVersion: '2025.1',
    boxes: [{ box: '7UF', amountCents: 10_000 }],
    reductionCents: 6600,
  })
})

test('has nothing to remember for a year without rules', () => {
  const old = summarizeYears([{ ...gift('a', 'generalInterest', 100), date: '2019-01-01' }], '2026-05-01', new Set())[0]
  expect(declarationOf(old, '2026-05-02')).toBeUndefined()
  expect(
    declarationGap(
      {
        taxYear: 2019,
        declaredOn: '2020-05-01',
        rulesVersion: '0',
        boxes: [{ box: '7UF', amountCents: 100 }],
        reductionCents: 66,
      },
      old,
    ),
  ).toEqual([{ box: '7UF', declaredCents: 100, nowCents: 0 }])
})

test('shows the boxes that changed since, and only those', () => {
  const before = [gift('a', 'generalInterest', 10_000)]
  const declared = declarationOf(yearOf(before), '2026-05-02')!
  expect(declarationGap(declared, yearOf(before))).toEqual([])
  expect(
    declarationGap(declared, yearOf([gift('a', 'generalInterest', 12_000), gift('b', 'personsInNeed', 5_000)])),
  ).toEqual([
    { box: '7UD', declaredCents: 0, nowCents: 5_000 },
    { box: '7UF', declaredCents: 10_000, nowCents: 12_000 },
  ])
})
