import { expect, test } from 'vitest'
import { rulesFor } from './rules/index.ts'
import { taxYearStatus } from './status.ts'

const status = (taxYear: number, today: string, declared = false) =>
  taxYearStatus(taxYear, rulesFor(taxYear), today, declared)

test('keeps the year ongoing until 31 December', () => {
  expect(status(2026, '2026-12-31')).toBe('ongoing')
})

test('asks to declare until the last online deadline', () => {
  expect(status(2025, '2026-01-01')).toBe('toDeclare')
  expect(status(2025, '2026-06-04')).toBe('toDeclare')
})

test('still asks to declare while the deadline is not announced', () => {
  expect(status(2026, '2027-06-30')).toBe('toDeclare')
})

// 2026: correction online from 29 July to 30 November.
test('offers the online correction while it is open, then a claim', () => {
  expect(status(2025, '2026-06-05')).toBe('claimable')
  expect(status(2025, '2026-07-29')).toBe('correctOnline')
  expect(status(2025, '2026-11-30')).toBe('correctOnline')
  expect(status(2025, '2026-12-01')).toBe('claimable')
})

// Délais de réclamation: 31 December 2028 for the income of 2025, taxed in 2026.
test('allows a claim until 31 December, three years after the donations', () => {
  expect(status(2023, '2026-12-31')).toBe('claimable')
  expect(status(2023, '2027-01-01')).toBe('tooLate')
})

test('never borrows the rules of another year', () => {
  expect(status(2022, '2026-12-24')).toBe('rulesToUpdate')
  expect(status(2027, '2028-03-01')).toBe('rulesToUpdate')
})

test('shows declared years as declared, whatever the date', () => {
  expect(status(2022, '2026-12-24', true)).toBe('declared')
})
