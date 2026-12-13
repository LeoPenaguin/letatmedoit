import { expect, test } from 'vitest'
import { claimDeadline, declarationDeadline, rulesFor } from './index.ts'

test.each([2023, 2024, 2025, 2026])('covers every day of %i with a 75 %% box', (taxYear) => {
  const { periods } = rulesFor(taxYear)!.personsInNeed
  expect(periods[0].from).toBe(`${String(taxYear)}-01-01`)
  expect(periods.at(-1)!.to).toBe(`${String(taxYear)}-12-31`)
})

test('has no rules nor declaration deadline for a year past its claim deadline', () => {
  expect(rulesFor(2022)).toBeUndefined()
  expect(declarationDeadline(2022)).toBe('')
  expect(declarationDeadline(2025)).toBe('2026-06-04')
})

test.each([2023, 2024, 2025, 2026])('sets the %i declaration deadline the next spring', (taxYear) => {
  expect(rulesFor(taxYear)!.declarationDeadline).toMatch(new RegExp(`^${String(taxYear + 1)}-0[56]-`))
})

test('marks only the year whose form is not out as provisional', () => {
  expect([2023, 2024, 2025, 2026].filter((taxYear) => rulesFor(taxYear)!.provisional)).toEqual([2026])
})

test('lets donations be claimed until 31 December, three years later', () => {
  expect(claimDeadline(2023)).toBe('2026-12-31')
  expect(claimDeadline(2022)).toBe('2025-12-31')
})
