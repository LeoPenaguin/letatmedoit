import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import { summarizeYears } from '@letatmedoit/core/tax/years.ts'
import { describe, expect, test } from 'vitest'
import {
  detailsOf,
  donationsOf,
  estimateOf,
  initialsOf,
  nextStepOf,
  sharesOf,
  todosOf,
  totalsOf,
  yearState,
} from './overview.ts'

const gift = (date: string, euros: number, kind: Receipt['kind'] = 'generalInterest'): Receipt => ({
  id: date,
  organization: 'Chorale des Quais',
  amountCents: Math.round(euros * 100),
  date,
  kind,
  kindToConfirm: false,
  european: false,
})
const GIFTS = [
  gift('2026-12-12', 270, 'personsInNeed'),
  gift('2026-03-14', 150),
  gift('2025-06-12', 105),
  gift('2024-05-09', 50),
  gift('2023-11-11', 90),
]
const yearsOn = (today: string, declared: number[] = [], gifts = GIFTS) =>
  summarizeYears(gifts, today, new Set(declared))
const todos = (today: string, declared: number[] = []) =>
  todosOf(yearsOn(today, declared), today).map(({ title, when, urgent }) => [title, when, urgent])

describe('what to do first', () => {
  test('puts the nearest deadline first, and the year still going on last', () => {
    expect(todos('2026-12-26', [2024])).toEqual([
      ['Réclamer les dons 2023', 'Le 1er janvier, ce sera trop tard.', true],
      ['Réclamer les dons 2025', "Jusqu'au 31 décembre 2028", false],
      ['Déclarer les dons 2026', 'Au printemps 2027', false],
    ])
  })

  test('says how to add a donation while the declaration can be corrected', () => {
    expect(todos('2026-08-01', [2023, 2024])[0]).toEqual([
      'Ajouter les dons 2025',
      "Jusqu'au 30 novembre 2026, en corrigeant votre déclaration",
      false,
    ])
  })

  test('has nothing for a declared year, nor once it is too late', () => {
    expect(todos('2027-01-01', [2024, 2025, 2026])).toEqual([])
  })
})

test('counts the days left in the last month', () => {
  const stateOn = (today: string) => yearState(yearsOn(today).at(-1)!, today)
  expect(stateOn('2026-11-01')).toEqual({ text: 'À réclamer', urgent: false })
  expect(stateOn('2026-12-26')).toEqual({ text: 'À réclamer, 5 jours', urgent: true })
  expect(stateOn('2026-12-30').text).toBe('À réclamer, 1 jour')
  expect(stateOn('2026-12-31').text).toBe('À réclamer, dernier jour')
  expect(stateOn('2027-01-01')).toEqual({ text: 'Trop tard', urgent: false })
})

test('says what is left to do for one donation', () => {
  const stepOn = (today: string, declared: number[] = []) => {
    const { title, when, ready } = nextStepOf(yearsOn(today, declared).at(-1)!, today)
    return [title, when, ready]
  }
  expect(stepOn('2023-12-01')).toEqual(['À déclarer au printemps 2024', 'Rien à faire avant.', false])
  expect(stepOn('2026-01-05')).toEqual(['Réclamer les dons 2023', "Jusqu'au 31 décembre 2026", true])
  expect(stepOn('2026-01-05', [2023])).toEqual(['Déclaré', "C'est terminé.", true])
  expect(stepOn('2027-01-01')).toEqual(['Trop tard', 'Le délai a pris fin le 31 décembre 2026.', false])
})

test('estimates a donation while its receipt is checked', () => {
  const estimate = estimateOf({ ...gift('2026-12-20', 60), kind: 'personsInNeed' }, '2026-12-26')
  expect(estimate).toMatchObject({ percent: 75, backCents: 4500 })
  expect(estimate.text).toContain('Classé dans les dons 2026.')
  expect(estimateOf(gift('2023-05-01', 60), '2027-01-01').backCents).toBeUndefined()
  expect(estimateOf(gift('2019-05-01', 60), '2026-12-26').text).toContain('Pas encore calculé')
})

test('lists what is known of a donation, and says what is not sure', () => {
  const [year] = yearsOn('2026-12-26')
  expect(detailsOf({ ...gift('2026-03-14', 150), kindToConfirm: true, number: 'R-1' }, year).slice(2)).toEqual([
    { name: 'Taux', value: '66 %, à confirmer' },
    { name: 'Reçu n°', value: 'R-1' },
    { name: 'Case à remplir', value: '7UF, provisoire' },
  ])
})

describe('shares', () => {
  test('owes what is not declared, and takes the percentage from every donation', () => {
    // 301,50 + 69,30 + 33 + 59,40 = 463,20 of 665.
    expect(totalsOf(yearsOn('2026-12-26', [2024]))).toEqual({ owedCents: 43_020, stateCents: 46_320, statePercent: 70 })
  })

  test('counts nothing from the State once it is too late', () => {
    expect(sharesOf(yearsOn('2027-01-01')).at(-1)).toEqual({ taxYear: 2023, stateCents: 0, givenCents: 9000 })
  })

  test('gives no figure without rules', () => {
    const years = yearsOn('2026-12-26', [], [gift('2019-05-01', 50)])
    expect(sharesOf(years)).toEqual([])
    expect(totalsOf(years).statePercent).toBeUndefined()
  })
})

describe('each donation', () => {
  test('gives back its own rate', () => {
    const { donations, otherTotalCents } = donationsOf(yearsOn('2026-12-26')[0])
    expect(donations.map(({ backCents }) => backCents)).toEqual([20_250, 9900])
    expect(otherTotalCents).toBeUndefined()
  })

  test('tells the total of the year when a ceiling or the rounding changes it', () => {
    // 3 000 € at 75 %, but only 2 000 € count at that rate: 1 500 + 660.
    const [capped] = yearsOn('2026-12-26', [], [gift('2026-05-01', 3000, 'personsInNeed')])
    expect(donationsOf(capped).otherTotalCents).toBe(216_000)
    const [rounded] = yearsOn('2026-12-26', [], [gift('2026-05-01', 12.5)])
    expect(donationsOf(rounded).otherTotalCents).toBe(858)
  })
})

test.each([
  ['Cantine des Lilas', 'CL'],
  ['Réseau Climat Vivant', 'RV'],
  ['Emmaüs', 'EM'],
  ["L'Été", 'LÉ'],
  ['…', ''],
])('shortens %s to %s', (organization, initials) => {
  expect(initialsOf({ organization })).toBe(initials)
})
