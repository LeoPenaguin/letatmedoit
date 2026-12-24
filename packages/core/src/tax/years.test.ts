import { expect, test } from 'vitest'
import type { Receipt } from '../receipts/receipt.ts'
import { isOwing, owedCents, summarizeYears } from './years.ts'

const gift = (id: string, date: string, amountCents = 10_000): Receipt => ({
  id,
  organization: 'Croix-Rouge',
  amountCents,
  date,
  kind: 'generalInterest',
  kindToConfirm: false,
  european: false,
})

const receipts = [gift('a', '2025-03-01'), gift('b', '2026-05-01'), gift('c', '2025-11-20'), gift('d', '2019-01-10')]

test('groups the receipts by year, newest year and newest receipt first', () => {
  const years = summarizeYears(receipts, '2026-12-24', new Set())
  expect(years.map(({ taxYear, receipts: ofYear }) => [taxYear, ofYear.map(({ id }) => id)])).toEqual([
    [2026, ['b']],
    [2025, ['c', 'a']],
    [2019, ['d']],
  ])
})

test('gives each year its status and what it is worth', () => {
  const [ongoing, claimable, unknown] = summarizeYears(receipts, '2026-12-24', new Set())
  expect(ongoing).toMatchObject({ status: 'ongoing', result: { reductionCents: 6600 } })
  expect(claimable).toMatchObject({ status: 'claimable', result: { reductionCents: 13_200 } })
  expect(unknown).toMatchObject({ status: 'rulesToUpdate', rules: undefined, result: undefined })
})

test('adds up only what is still owed', () => {
  const years = summarizeYears(receipts, '2026-12-24', new Set([2025]))
  expect(years.map(isOwing)).toEqual([true, false, false])
  expect(owedCents(years)).toBe(6600)
  expect(owedCents(summarizeYears(receipts, '2026-12-24', new Set()))).toBe(19_800)
  expect(owedCents([])).toBe(0)
})

test('counts nothing for a year still going on without rules', () => {
  expect(owedCents(summarizeYears([gift('e', '2031-01-02')], '2031-06-01', new Set()))).toBe(0)
})
