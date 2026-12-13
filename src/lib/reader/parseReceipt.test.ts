import { expect, test } from 'vitest'
import { parseFrenchDate, parseReceipt } from './parseReceipt.ts'

test('reads dates written with figures or in words', () => {
  expect(parseFrenchDate('05/11/2025')).toBe('2025-11-05')
  expect(parseFrenchDate('5-3-2026')).toBe('2026-03-05')
  expect(parseFrenchDate('2 février 2026')).toBe('2026-02-02')
  expect(parseFrenchDate('1er Août 2025')).toBe('2025-08-01')
})

test('reads no date from words that are not one', () => {
  expect(parseFrenchDate('12 lunes 2026')).toBeUndefined()
  expect(parseFrenchDate('bientôt')).toBeUndefined()
})

test('finds nothing in a text that is not a receipt', () => {
  expect(parseReceipt('Lettre d’information\nMerci de votre fidélité.')).toEqual({
    organization: undefined,
    amountCents: undefined,
    date: undefined,
    kind: undefined,
    number: undefined,
  })
})

test('takes the first label found, and the amount next to « Montant »', () => {
  expect(parseReceipt('Bénéficiaire : Club de lecture\nMontant : 30 €\nDate du don : 03/04/2026')).toEqual({
    organization: 'Club de lecture',
    amountCents: 3000,
    date: '2026-04-03',
    kind: undefined,
    number: undefined,
  })
})

test('recognizes help to persons in need from the article cited', () => {
  expect(parseReceipt('Organisme visé au 1 ter de l’article 200 du CGI').kind).toBe('personsInNeed')
  expect(parseReceipt("Organisme visé au 1 ter de l'article 200 du CGI").kind).toBe('personsInNeed')
})
