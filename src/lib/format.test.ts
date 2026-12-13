import { expect, test, vi } from 'vitest'
import { formatDate, formatEuros, parseEuros, today } from './format.ts'

test('formats cents as French euros', () => {
  expect(formatEuros(123_456)).toBe('1 234,56 €')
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
