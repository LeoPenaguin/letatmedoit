import { expect, test, vi } from 'vitest'
import {
  formatAmountInput,
  formatDate,
  formatDateInput,
  formatDay,
  formatEuros,
  formatShortEuros,
  parseEuros,
  today,
} from './format.ts'

test('formats cents as French euros', () => {
  expect(formatEuros(123_456)).toBe('1 234,56 €')
})

test('writes cents back as typed in an amount field', () => {
  expect(formatAmountInput(1250)).toBe('12,50')
  expect(formatAmountInput(5000)).toBe('50,00')
  expect(parseEuros(formatAmountInput(1999))).toBe(1999)
})

test('formats a date in long French form, without shifting the day', () => {
  expect(formatDate('2026-12-31')).toBe('31 décembre 2026')
})

test("gives today's date in the local time zone", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 13, 23, 30) })
  expect(today()).toBe('2026-12-13')
  vi.useRealTimers()
})

test.each([
  ['50', 5000],
  ['12,50', 1250],
  ['12.5', 1250],
  ['1 200 €', 120_000],
  ['0,29', 29],
])('reads %s as %i cents', (text, cents) => {
  expect(parseEuros(text)).toBe(cents)
})

test.each(['', '0', 'abc', '12,345', '-5', '1,2,3'])('refuses %j', (text) => {
  expect(parseEuros(text)).toBeUndefined()
})

test('writes a whole amount without cents', () => {
  expect(formatShortEuros(42_000)).toBe('420\u00A0€')
  expect(formatShortEuros(42_050)).toBe('420,50\u00A0€')
})

test('writes the first of the month as French does', () => {
  expect(formatDay('2027-01-01')).toBe('1er janvier')
  expect(formatDate('2027-01-01')).toBe('1er janvier 2027')
  expect(formatDay('2026-12-11')).toBe('11 décembre')
})

test('writes a date as it is typed', () => {
  expect(formatDateInput('2025-03-12')).toBe('12/03/2025')
})
