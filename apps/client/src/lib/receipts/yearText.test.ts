import { summarizeYears } from '@letatmedoit/core/tax/years.ts'
import { expect, test } from 'vitest'
import { toReceipt, yearText } from './yearText.ts'

const receipt = toReceipt({
  id: 'a',
  fields: {
    organization: 'Croix-Rouge',
    amountCents: 5000,
    date: '2025-03-12',
    kind: 'generalInterest',
    number: 'R-1',
  },
})

const textOn = (today: string, declared: number[] = [], date = '2025-03-12') =>
  yearText(summarizeYears([{ ...receipt!, date }], today, new Set(declared))[0])

test('reads a checked receipt, and leaves out an incomplete one', () => {
  expect(receipt).toEqual({
    id: 'a',
    organization: 'Croix-Rouge',
    amountCents: 5000,
    date: '2025-03-12',
    kind: 'generalInterest',
    kindToConfirm: false,
    european: false,
    number: 'R-1',
  })
  expect(toReceipt({ id: 'b', fields: { organization: 'Croix-Rouge' } })).toBeUndefined()
})

test('says what each year waits for, and until when', () => {
  expect(textOn('2025-06-01')).toEqual({
    short: 'À déclarer',
    long: 'À déclarer au printemps 2026. Rien à faire avant.',
  })
  expect(textOn('2026-05-01').long).toBe("À déclarer. Vous avez jusqu'au 4 juin 2026.")
  expect(textOn('2026-08-01').long).toBe(
    "À ajouter en corrigeant votre déclaration en ligne. Vous avez jusqu'au 30 novembre 2026.",
  )
  expect(textOn('2026-12-24')).toEqual({
    short: 'À réclamer',
    long: "À réclamer. Vous avez jusqu'au 31 décembre 2028.",
  })
  expect(textOn('2029-01-02').long).toBe('Trop tard. Le délai a pris fin le 31 décembre 2028.')
  expect(textOn('2026-12-24', [2025])).toEqual({ short: 'Déclaré', long: "Déclarés. C'est terminé." })
  expect(textOn('2026-12-24', [], '2019-05-01').long).toBe(
    "Les règles de 2019 ne sont pas dans l'appli : rien ne peut être calculé.",
  )
  // 2026 has no declaration deadline yet.
  expect(textOn('2027-03-01', [], '2026-05-01').long).toBe('À déclarer au printemps 2027.')
})
