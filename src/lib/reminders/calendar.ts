// Two yearly reminders, as an iCalendar file (RFC 5545) any calendar app can import.

type Reminder = { id: string; month: number; day: number; summary: string; description: string }

// Mid-December for the last donations of the year, early April when the declaration opens (cadrage).
const REMINDERS: Reminder[] = [
  {
    id: 'last-donations',
    month: 12,
    day: 15,
    summary: "L'État me doit : derniers dons de l'année",
    description: "Un don fait avant le 31 décembre baisse tes impôts de l'an prochain.",
  },
  {
    id: 'declaration',
    month: 4,
    day: 10,
    summary: "L'État me doit : déclare tes dons",
    description: "La déclaration de revenus est ouverte : l'appli te dit quoi mettre dans quelle case.",
  },
]

const MAX_LINE_OCTETS = 75

// Long lines are folded: at most 75 octets each, the next ones starting with a space.
function fold(line: string) {
  const lines = ['']
  for (const character of line) {
    const current = lines.length - 1
    const limit = current === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1
    if (new TextEncoder().encode(lines[current] + character).length > limit) lines.push(character)
    else lines[current] += character
  }
  return lines.join('\r\n ')
}

// Backslashes, semicolons and commas are escaped in text values.
const escapeText = (text: string) => text.replace(/[\\;,]/gu, (match) => `\\${match}`)

const pad = (value: number) => String(value).padStart(2, '0')

// The next time this day comes, today included; today: YYYY-MM-DD.
function nextDate(today: string, month: number, day: number) {
  const thisYear = Number(today.slice(0, 4))
  const date = `${String(thisYear)}${pad(month)}${pad(day)}`
  return date >= today.replaceAll('-', '') ? date : `${String(thisYear + 1)}${pad(month)}${pad(day)}`
}

function event(reminder: Reminder, today: string, url: string, stamp: string) {
  return [
    'BEGIN:VEVENT',
    `UID:${reminder.id}@letatmedoit`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${nextDate(today, reminder.month, reminder.day)}`,
    'RRULE:FREQ=YEARLY',
    `SUMMARY:${escapeText(reminder.summary)}`,
    `DESCRIPTION:${escapeText(`${reminder.description} ${url}`)}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(reminder.summary)}`,
    'TRIGGER;RELATED=START:PT9H', // 9 a.m. on the day
    'END:VALARM',
    'END:VEVENT',
  ]
}

// today: YYYY-MM-DD; now: the creation time of the file; url: where the reminders lead.
export function remindersCalendar(today: string, now: Date, url: string) {
  const stamp = now.toISOString().replace(/[-:]/gu, '').replace(/\.\d+/u, '')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//letatmedoit//rappels//FR',
    'CALSCALE:GREGORIAN',
    ...REMINDERS.flatMap((reminder) => event(reminder, today, url, stamp)),
    'END:VCALENDAR',
  ]
  return `${lines.map(fold).join('\r\n')}\r\n`
}
