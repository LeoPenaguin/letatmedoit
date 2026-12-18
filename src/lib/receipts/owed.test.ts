import { expect, test } from 'vitest'
import { owedSummary } from './owed.ts'
import { recapByYear } from './recap.ts'
import type { Receipt } from './store.ts'

const receipt = (
  id: string,
  date: string,
  amountCents: number,
  kind: Receipt['kind'] = 'generalInterest',
): Receipt => ({
  id,
  organization: 'Association',
  kind,
  amountCents,
  date,
})

// The receipts of the screenshot that led to this frame, on 18 December 2026.
const receipts = [
  receipt('a', '2026-11-16', 1000),
  receipt('b', '2025-03-12', 900),
  receipt('c', '2025-02-10', 3500),
  receipt('d', '2024-04-06', 783),
  receipt('e', '2024-03-12', 5500),
]

test('adds up the reduction of the years still to declare or claim, the declared ones apart', () => {
  expect(owedSummary(recapByYear(receipts, [2025], '2026-12-18'))).toEqual({
    years: [
      { taxYear: 2026, status: 'ongoing', boxes: ['7UF'], reductionCents: 660 },
      { taxYear: 2025, status: 'declared', boxes: ['7UF'], reductionCents: 2904 },
      { taxYear: 2024, status: 'claimable', boxes: ['7UF'], reductionCents: 4147 },
    ],
    totalCents: 4807,
    urgent: { taxYear: 2024, status: 'claimable', countdown: 'Plus que 378 jours.' },
  })
})

test('puts first the deadline that comes first', () => {
  const summary = owedSummary(
    recapByYear([receipt('a', '2025-03-12', 900), receipt('b', '2024-03-12', 900)], [], '2026-05-01'),
  )
  expect(summary?.urgent).toMatchObject({ taxYear: 2025, status: 'toDeclare' })
})

test('has no urgent year once everything is declared, and shows nothing for years too late', () => {
  expect(owedSummary(recapByYear([receipt('a', '2025-03-12', 900)], [2025], '2026-12-18'))).toMatchObject({
    totalCents: 0,
    urgent: undefined,
  })
  expect(owedSummary(recapByYear([receipt('a', '2019-03-12', 900)], [], '2026-12-18'))).toBeUndefined()
})

test('has no urgent year while the only open one is still going on', () => {
  expect(owedSummary(recapByYear([receipt('a', '2026-03-12', 900)], [], '2026-12-18'))?.urgent).toBeUndefined()
})
