import type { YearSummary } from '@letatmedoit/core/tax/years.ts'

export type Deadline = { id: string; date: string; title: string }

// The last days still ahead for a year that waits for something. Dates come from the rules, never written here.
export function deadlinesOf({ taxYear, status, rules }: YearSummary, today: string): Deadline[] {
  if (!rules || status === 'declared' || status === 'tooLate' || status === 'rulesToUpdate') return []
  const year = String(taxYear)
  const candidates: Deadline[] = [
    ...(rules.declarationDeadline
      ? [{ id: 'declare', date: rules.declarationDeadline.date, title: `Dernier jour pour déclarer vos dons ${year}` }]
      : [
          // No official day yet: a nudge in the spring, not a deadline.
          {
            id: 'declare',
            date: `${String(rules.declaredIn)}-05-01`,
            title: `Penser à déclarer vos dons ${year} : la date limite est sur impots.gouv.fr`,
          },
        ]),
    ...(rules.onlineCorrection
      ? [
          {
            id: 'correct',
            date: rules.onlineCorrection.to,
            title: `Dernier jour pour ajouter vos dons ${year} en corrigeant votre déclaration en ligne`,
          },
        ]
      : []),
    {
      id: 'claim',
      date: rules.claimDeadline.date,
      title: `Dernier jour pour réclamer la baisse d'impôt de vos dons ${year}`,
    },
  ]
  return candidates
    .filter(({ date }) => date >= today)
    .map((deadline) => ({ ...deadline, id: `${year}-${deadline.id}` }))
}

const compact = (date: string) => date.replaceAll('-', '')
const escape = (text: string) => text.replaceAll('\\', '\\\\').replaceAll(';', '\\;').replaceAll(',', '\\,')

const dayAfter = (date: string) => {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + 1)
  return day.toISOString().slice(0, 10)
}

// An iCalendar file of whole-day events, each with a reminder two weeks before. No link of any kind.
// ponytail: long lines are not folded at 75 octets; Calendar reads them, fold them if another app does not.
export function calendarFile(deadlines: Deadline[], today: string) {
  const events = deadlines.flatMap(({ id, date, title }) => [
    'BEGIN:VEVENT',
    `UID:${id}@letatmedoit`,
    `DTSTAMP:${compact(today)}T000000Z`,
    `DTSTART;VALUE=DATE:${compact(date)}`,
    `DTEND;VALUE=DATE:${compact(dayAfter(date))}`,
    `SUMMARY:${escape(title)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escape(title)}`,
    'TRIGGER:-P14D',
    'END:VALARM',
    'END:VEVENT',
  ])
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    "PRODID:-//L'État me doit//FR",
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
