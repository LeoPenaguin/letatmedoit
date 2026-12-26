import { formatEuros } from '@letatmedoit/core/format/format.ts'
import { expect, test } from 'vitest'
import type { StoredReceipt } from '#lib/storage/receiptStore.ts'
import { checkForm, doubtsOf, hasQuestion, toForm } from './checkForm.ts'

const draft: StoredReceipt = {
  id: 'd1',
  fields: {
    organization: 'Croix-Rouge',
    amountCents: 5000,
    date: '2026-03-12',
    kind: 'personsInNeed',
    kindToConfirm: true,
    european: false,
    number: 'R-42',
  },
}

test('fills the form with what was read', () => {
  expect(toForm(draft)).toEqual({
    organization: 'Croix-Rouge',
    amount: '50,00',
    date: '12/03/2026',
    answer: 'personsInNeed',
    european: false,
  })
  expect(toForm({ id: 'd2', fields: {} })).toEqual({
    organization: '',
    amount: '',
    date: '',
    answer: '',
    european: false,
  })
})

test('turns a checked form into a receipt', () => {
  expect(checkForm({ ...toForm(draft), amount: '12,50 €' }, draft)).toEqual({
    receipt: {
      id: 'd1',
      organization: 'Croix-Rouge',
      amountCents: 1250,
      date: '2026-03-12',
      kind: 'personsInNeed',
      kindToConfirm: false,
      european: false,
      number: 'R-42',
    },
  })
})

test('counts « Je ne sais pas » at the most prudent rate, to confirm', () => {
  const result = checkForm({ ...toForm(draft), answer: 'unknown' }, draft)
  expect(result).toMatchObject({ receipt: { kind: 'generalInterest', kindToConfirm: true } })
  expect(toForm({ ...draft, fields: { kind: 'generalInterest', kindToConfirm: true } }).answer).toBe('unknown')
})

test('keeps a rare kind read on the receipt', () => {
  const heritage: StoredReceipt = { id: 'd3', fields: { kind: 'religiousHeritage' } }
  expect(checkForm({ ...toForm(draft), answer: 'generalInterest' }, heritage)).toMatchObject({
    receipt: { kind: 'religiousHeritage' },
  })
})

test('says what is missing, field by field', () => {
  expect(checkForm({ organization: ' ', amount: '0', date: '31/02/2026', answer: '', european: false }, draft)).toEqual(
    {
      errors: {
        organization: "Écrivez le nom de l'organisme.",
        amount: 'Écrivez le montant du don, par exemple 50 ou 12,50.',
        date: 'Écrivez la date du don, par exemple 12/03/2025.',
        answer: 'Choisissez une réponse, même « Je ne sais pas ».',
      },
    },
  )
  expect(checkForm({ ...toForm(draft), date: '12/03' }, draft)).toHaveProperty('errors.date')
  expect(checkForm({ ...toForm(draft), amount: 'beaucoup' }, draft)).toHaveProperty('errors.amount')
})

test('fills the message to the charity with what is known', async () => {
  const { charityMessage } = await import('./charityMessage.ts')
  expect(charityMessage(toForm(draft), draft)).toBe(
    `Bonjour, j'ai fait un don de ${formatEuros(5000)} le 12 mars 2026, reçu n° R-42. Ouvre-t-il droit à la réduction d'impôt de 75 % (article 200, 1 ter du code général des impôts) ou de 66 % ? Merci !`,
  )
  expect(charityMessage({ ...toForm(draft), amount: '', date: '' }, { id: 'x', fields: {} })).toContain(
    'un don de [montant] le [date].',
  )
})

test('says what the reading left open, until the person answers', () => {
  const scan: StoredReceipt = { ...draft, originalExtension: 'pdf' }
  expect(doubtsOf(toForm(scan), scan)).toEqual({ answer: 'Le reçu ne le dit pas, à confirmer' })
  expect(doubtsOf({ ...toForm(scan), answer: 'generalInterest' }, scan)).toEqual({})
  expect(Object.keys(doubtsOf({ ...toForm(scan), amount: '' }, scan))).toEqual(['amount', 'answer'])
  expect(doubtsOf(toForm({ id: 'd2', fields: {} }), { id: 'd2', fields: {} })).toEqual({})
  expect(hasQuestion(scan)).toBe(true)
  expect(hasQuestion({ ...scan, fields: { ...scan.fields, kindToConfirm: false } })).toBe(false)
  expect(hasQuestion({ id: 'd2', fields: {} })).toBe(true)
})
