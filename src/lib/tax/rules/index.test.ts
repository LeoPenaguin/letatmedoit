import { expect, test } from 'vitest'
import { canCorrectOnline, claimDeadline, declarationDeadline, rulesFor } from './index.ts'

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

// 2026: open from 29 July to 30 November. https://www.impots.gouv.fr/actualite/ouverture-du-service-de-correction-des-declarations-de-revenus-en-ligne-1
test.each([
  ['2026-08-01', true],
  ['2026-11-30', true],
  ['2026-07-31', false],
  ['2026-12-01', false],
  ['2027-09-15', false],
])('corrects the 2025 declaration online on %s: %s', (today, expected) => {
  expect(canCorrectOnline(2025, today)).toBe(expected)
})
