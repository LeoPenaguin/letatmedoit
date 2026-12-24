import { expect, test } from 'vitest'
import { findDate, findDates, parseFrenchDate } from './parseDate.ts'

test('reads dates written with figures or in words', () => {
  expect(parseFrenchDate('05/11/2025')).toBe('2025-11-05')
  expect(parseFrenchDate('5-3-2026')).toBe('2026-03-05')
  expect(parseFrenchDate('5.3.26')).toBe('2026-03-05')
  expect(parseFrenchDate('2026-03-05')).toBe('2026-03-05')
  expect(parseFrenchDate('2 février 2026')).toBe('2026-02-02')
  expect(parseFrenchDate('1er Août 2025')).toBe('2025-08-01')
})

test('reads months shortened or without their accents', () => {
  expect(parseFrenchDate('3 févr. 2026')).toBe('2026-02-03')
  expect(parseFrenchDate('3 fevrier 2026')).toBe('2026-02-03')
  expect(parseFrenchDate('14 juil. 2025')).toBe('2025-07-14')
  expect(parseFrenchDate('14 juin 2025')).toBe('2025-06-14')
  expect(parseFrenchDate('9 sept 2025')).toBe('2025-09-09')
})

test('reads dates whose figures sit in boxes', () => {
  expect(parseFrenchDate('1 2 0 3 2 0 2 6')).toBe('2026-03-12')
  expect(parseFrenchDate('12 03 2026')).toBe('2026-03-12')
  expect(parseFrenchDate('12 / 03 / 2026')).toBe('2026-03-12')
})

test('reads no date from words or figures that are not one', () => {
  expect(parseFrenchDate('12 lunes 2026')).toBeUndefined()
  expect(parseFrenchDate('14 jul 2025')).toBeUndefined()
  expect(parseFrenchDate('31/02/2026')).toBeUndefined()
  expect(parseFrenchDate('bientôt')).toBeUndefined()
})

test('lists every date in the order of the text', () => {
  expect(findDates('Du 3 mars 2025 au 31/12/2025')).toEqual(['2025-03-03', '2025-12-31'])
})

test('dates a yearly receipt on the last day of its period', () => {
  expect(findDate('Du 01/01/2025 au 31/12/2025')).toBe('2025-12-31')
})
