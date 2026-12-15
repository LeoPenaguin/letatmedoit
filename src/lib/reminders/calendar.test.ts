import { expect, test } from 'vitest'
import { remindersCalendar } from './calendar.ts'

const NOW = new Date('2026-12-14T10:30:00.123Z')
const URL = 'https://letatmedoit.example/'

const unfold = (calendar: string) => calendar.replaceAll('\r\n ', '')

test('reminds of the last donations in mid-December and of the declaration in early April, every year', () => {
  const calendar = unfold(remindersCalendar('2026-12-14', NOW, URL))
  expect(calendar).toMatch(/^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/u)
  expect(calendar).toContain('DTSTART;VALUE=DATE:20261215')
  expect(calendar).toContain('DTSTART;VALUE=DATE:20270410')
  expect(calendar.match(/RRULE:FREQ=YEARLY/gu)).toHaveLength(2)
  expect(calendar).toContain("SUMMARY:L'État me doit : déclare tes dons")
  expect(calendar).toContain(`URL:${URL}`)
  expect(calendar).toContain('DTSTAMP:20261214T103000Z')
  expect(calendar).toMatch(/END:VCALENDAR\r\n$/u)
})

test("starts next year once this year's day has passed, and today when it is today", () => {
  expect(remindersCalendar('2026-12-16', NOW, URL)).toContain('DTSTART;VALUE=DATE:20271215')
  expect(remindersCalendar('2026-04-10', NOW, URL)).toContain('DTSTART;VALUE=DATE:20260410')
})

test('folds lines over 75 octets and escapes commas', () => {
  const calendar = remindersCalendar('2026-12-14', NOW, URL)
  for (const line of calendar.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  expect(unfold(calendar)).toContain(
    "La déclaration de revenus est ouverte : l'appli te dit quoi mettre dans quelle case.",
  )
  expect(unfold(remindersCalendar('2026-12-14', NOW, 'https://a.example/?x=1,2;3'))).toContain(
    'URL:https://a.example/?x=1,2;3',
  )
  expect(unfold(remindersCalendar('2026-12-14', NOW, 'https://a.example/?x=1,2;3'))).toContain(
    'case. https://a.example/?x=1\\,2\\;3',
  )
})
