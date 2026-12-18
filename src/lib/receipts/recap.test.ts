import { expect, test } from 'vitest'
import { recapByYear } from './recap.ts'
import type { Receipt } from './store.ts'

const receipt = (
  id: string,
  date: string,
  amountCents: number,
  kind: Receipt['kind'] = 'generalInterest',
): Receipt => ({
  id,
  organization: 'Association',
  kind,
  amountCents,
  date,
})

const TODAY = '2026-12-13' // the example of the brief

test('groups receipts by year of donation, most recent first', () => {
  const recaps = recapByYear(
    [receipt('a', '2024-05-01', 1000), receipt('b', '2026-02-01', 3000), receipt('c', '2024-11-01', 500)],
    [],
    TODAY,
  )
  expect(recaps.map(({ taxYear, totalCents }) => ({ taxYear, totalCents }))).toEqual([
    { taxYear: 2026, totalCents: 3000 },
    { taxYear: 2024, totalCents: 1500 },
  ])
})

test('estimates the reduction and the boxes of a year', () => {
  const [recap] = recapByYear(
    [receipt('a', '2025-03-01', 10_000), receipt('b', '2025-11-01', 4000, 'personsInNeed')],
    [],
    TODAY,
  )
  expect(recap.result).toEqual({
    boxes: [
      { box: '7UQ', amountCents: 4000 },
      { box: '7UF', amountCents: 10_000 },
    ],
    reductionCents: 3000 + 6600,
    carryOverCents: 0,
  })
})

test('lists the receipts of each year, most recent first', () => {
  const [recap] = recapByYear([receipt('a', '2024-05-01', 1000), receipt('b', '2024-11-01', 500)], [], TODAY)
  expect(recap.receipts.map(({ id }) => id)).toEqual(['b', 'a'])
})

test('has no estimate for a year past its claim deadline', () => {
  const [recap] = recapByYear([receipt('a', '2022-05-01', 1000)], [], TODAY)
  expect(recap).toMatchObject({ status: 'tooLate', result: undefined })
  expect(recap.message).toBe('Le délai est dépassé pour cette année. Tes reçus restent ici, en archive.')
})

test.each([
  [2026, '2026-12-13', [], 'Dons à déclarer au printemps 2027.'],
  [2025, '2026-04-10', [], 'À déclarer avant le 4 juin 2026.'],
  [2025, '2026-04-10', [2025], 'Déclaré. Garde tes reçus en cas de contrôle.'],
  [2023, '2026-12-13', [], "Pas encore déclaré ? Tu peux encore le réclamer jusqu'au 31 décembre 2026."],
])('tells where the %i donations stand on %s', (taxYear, todayDate, declared, message) => {
  const [recap] = recapByYear([receipt('a', `${String(taxYear)}-06-01`, 1000)], declared, todayDate)
  expect(recap.message).toBe(message)
})

test.each([
  [2025, '2026-04-10', 'Plus que 55 jours.'], // until the declaration deadline, 4 June 2026
  [2023, '2026-12-14', 'Plus que 17 jours.'], // until the claim deadline, 31 December 2026
  [2023, '2026-12-30', "Plus qu'un jour."],
  [2023, '2026-12-31', "C'est le dernier jour."],
])('counts the days left for the %i donations on %s', (taxYear, todayDate, countdown) => {
  const [recap] = recapByYear([receipt('a', `${String(taxYear)}-06-01`, 1000)], [], todayDate)
  expect(recap.countdown).toBe(countdown)
})

test('counts no days when there is nothing to do', () => {
  for (const [taxYear, todayDate, declared] of [
    [2026, '2026-12-13', []],
    [2025, '2026-04-10', [2025]],
    [2020, '2026-12-13', []],
  ] as const) {
    const [recap] = recapByYear([receipt('a', `${String(taxYear)}-06-01`, 1000)], [...declared], todayDate)
    expect(recap.countdown).toBeUndefined()
  }
})

test('gives each receipt the box its donation goes in, when the year has rules', () => {
  const [recap] = recapByYear(
    [receipt('a', '2025-10-20', 1000, 'personsInNeed'), receipt('b', '2025-01-05', 1000)],
    [],
    TODAY,
  )
  expect(recap.receipts.map(({ id, box }) => ({ id, box }))).toEqual([
    { id: 'a', box: '7UQ' },
    { id: 'b', box: '7UF' },
  ])
  const [tooLate] = recapByYear([receipt('c', '2022-05-01', 1000)], [], TODAY)
  expect(tooLate.receipts[0].box).toBeUndefined()
})
