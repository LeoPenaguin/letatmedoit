import { formatDate, formatEuros, parseEuros } from '@letatmedoit/core/format/format.ts'
import { parseFrenchDate } from '@letatmedoit/core/parsing/parseDate.ts'
import type { StoredReceipt } from '#lib/storage/receiptStore.ts'
import type { CheckForm } from './checkForm.ts'

// The message of the annex, part 4, filled with what the person knows. Placeholders stay for the rest.
export function charityMessage(form: CheckForm, draft: StoredReceipt) {
  const amountCents = parseEuros(form.amount)
  const amount = amountCents === undefined ? '[montant]' : formatEuros(amountCents)
  const day = parseFrenchDate(form.date)
  const date = day ? formatDate(day) : '[date]'
  const number = draft.fields.number ? `, reçu n° ${draft.fields.number}` : ''
  return `Bonjour, j'ai fait un don de ${amount} le ${date}${number}. Ouvre-t-il droit à la réduction d'impôt de 75 % (article 200, 1 ter du code général des impôts) ou de 66 % ? Merci !`
}
