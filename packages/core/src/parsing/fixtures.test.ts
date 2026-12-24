import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { parseReceipt, parseReceipts } from './parseReceipt.ts'

// Fictitious receipts, as pdf.js gives their text (see fixtures/README.md).
const read = (name: string) => parseReceipt(readFileSync(new URL(`fixtures/${name}.txt`, import.meta.url), 'utf8'))

test('reads a Cerfa receipt for a general-interest charity, and asks for its kind', () => {
  expect(read('cerfa-general-interest')).toEqual({
    organization: 'Association Les Amis du Square',
    amountCents: 5000,
    date: '2026-03-12',
    kind: undefined,
    european: false,
    number: '2026-0042',
  })
})

test('reads a Cerfa receipt for help to persons in need from the article it cites', () => {
  expect(read('cerfa-persons-in-need')).toEqual({
    organization: 'Les Paniers Solidaires',
    amountCents: 12_000,
    date: '2025-11-05',
    kind: {
      kind: 'personsInNeed',
      certain: true,
      clue: "Organisme d'aide aux personnes en difficulté (article 200-1 ter du CGI)",
    },
    european: false,
    number: 'PS-2025-11873',
  })
})

test('does not read help to persons in need from the full list of the official model', () => {
  expect(read('cerfa-full-list')).toEqual({
    organization: 'Les Jardins Partagés du Canal',
    amountCents: 6000,
    date: '2026-09-15',
    kind: undefined,
    european: false,
    number: '2026-0117',
  })
})

test('reads the receipt of an online donation platform', () => {
  expect(read('online-platform')).toMatchObject({
    organization: 'Chorale du Vieux Port',
    amountCents: 120_000,
    date: '2026-02-02',
    kind: undefined,
    number: '98765-2026',
  })
})

test('finds no field in a text that is not a receipt', () => {
  expect(read('not-a-receipt')).toEqual({
    organization: undefined,
    amountCents: undefined,
    date: undefined,
    kind: undefined,
    european: false,
    number: undefined,
  })
})

const readAll = (name: string) => parseReceipts(readFileSync(new URL(`fixtures/${name}.txt`, import.meta.url), 'utf8'))

test('splits a summary receipt into one gift per line, over two years', () => {
  const gifts = readAll('summary-two-years')
  expect(gifts.map(({ date, amountCents }) => [date, amountCents])).toEqual([
    ['2025-11-15', 3000],
    ['2025-12-15', 3000],
    ['2026-01-15', 3000],
  ])
  expect(new Set(gifts.map(({ organization, number }) => `${String(organization)} ${String(number)}`))).toEqual(
    new Set(['Fondation des Jardins Partagés RR-2026-0007']),
  )
})

test('keeps a summary receipt whole when its lines do not make its total', () => {
  expect(readAll('summary-wrong-total')).toEqual([read('summary-wrong-total')])
  expect(readAll('summary-wrong-total')[0]).toMatchObject({ amountCents: 36_000 })
})

test('keeps a receipt for one gift whole', () => {
  expect(readAll('cerfa-general-interest')).toEqual([read('cerfa-general-interest')])
})
