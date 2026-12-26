import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import { summarizeYears } from '@letatmedoit/core/tax/years.ts'
import { expect, test } from 'vitest'
import { calendarFile, deadlinesOf } from './calendar.ts'

const gift = (date: string): Receipt => ({
  id: date,
  organization: 'Association',
  amountCents: 1000,
  date,
  kind: 'generalInterest',
  kindToConfirm: false,
  european: false,
})

const yearOn = (date: string, today: string, declared: number[] = []) =>
  summarizeYears([gift(date)], today, new Set(declared))[0]

test('keeps the deadlines still ahead, from the rules', () => {
  expect(deadlinesOf(yearOn('2025-03-01', '2026-05-01'), '2026-05-01').map(({ id, date }) => [id, date])).toEqual([
    ['2025-declare', '2026-06-04'],
    ['2025-correct', '2026-11-30'],
    ['2025-claim', '2028-12-31'],
  ])
  expect(deadlinesOf(yearOn('2025-03-01', '2026-12-24'), '2026-12-24').map(({ id }) => id)).toEqual(['2025-claim'])
  // No declaration deadline announced yet for 2026: a nudge in the spring.
  expect(deadlinesOf(yearOn('2026-03-01', '2026-12-24'), '2026-12-24').map(({ id, date }) => [id, date])).toEqual([
    ['2026-declare', '2027-05-01'],
    ['2026-claim', '2029-12-31'],
  ])
})

test('has nothing to remind for a year that waits for nothing', () => {
  expect(deadlinesOf(yearOn('2025-03-01', '2026-12-24', [2025]), '2026-12-24')).toEqual([])
  expect(deadlinesOf(yearOn('2019-03-01', '2026-12-24'), '2026-12-24')).toEqual([])
})

test('writes whole-day events with a reminder, and no link', () => {
  const file = calendarFile(
    [{ id: '2025-claim', date: '2028-12-31', title: 'Réclamer, vite; avant la fin' }],
    '2026-12-24',
  )
  expect(file.split('\r\n')).toEqual([
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    "PRODID:-//L'État me doit//FR",
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:2025-claim@letatmedoit',
    'DTSTAMP:20261224T000000Z',
    'DTSTART;VALUE=DATE:20281231',
    'DTEND;VALUE=DATE:20290101',
    'SUMMARY:Réclamer\\, vite\\; avant la fin',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Réclamer\\, vite\\; avant la fin',
    'TRIGGER:-P14D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ])
  expect(file).not.toMatch(/https?:|tauri:|URL/u)
})
