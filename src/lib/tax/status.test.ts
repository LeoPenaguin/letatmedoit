import { expect, test } from 'vitest'
import { taxYearStatus } from './status.ts'

test('keeps the current year ongoing until 31 December', () => {
  expect(taxYearStatus(2026, '2026-12-13', false)).toBe('ongoing')
  expect(taxYearStatus(2026, '2026-12-31', false)).toBe('ongoing')
})

test('asks to declare from 1 January until the last online deadline', () => {
  expect(taxYearStatus(2025, '2026-01-01', false)).toBe('toDeclare')
  expect(taxYearStatus(2025, '2026-06-04', false)).toBe('toDeclare')
})

test('turns undeclared donations into a claim the day after the deadline', () => {
  expect(taxYearStatus(2025, '2026-06-05', false)).toBe('claimable')
})

// Example of the brief, on 13 December 2026: donations of 2023 can still be claimed, those of 2022 cannot.
test('allows a claim until 31 December, three years after the donations', () => {
  expect(taxYearStatus(2023, '2026-12-13', false)).toBe('claimable')
  expect(taxYearStatus(2023, '2026-12-31', false)).toBe('claimable')
  expect(taxYearStatus(2023, '2027-01-01', false)).toBe('tooLate')
  expect(taxYearStatus(2022, '2026-12-13', false)).toBe('tooLate')
})

test('shows declared years as declared, whatever the date', () => {
  expect(taxYearStatus(2025, '2026-03-01', true)).toBe('declared')
  expect(taxYearStatus(2022, '2026-12-13', true)).toBe('declared')
})
