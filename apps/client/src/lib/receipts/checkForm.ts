import { formatAmountInput, parseEuros } from '@letatmedoit/core/format/format.ts'
import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import type { DonationKind } from '@letatmedoit/core/tax/kinds.ts'
import type { StoredReceipt } from '#lib/storage/receiptStore.ts'

// The answers to « Que fait surtout cette association ? ». « Je ne sais pas » counts at the most prudent rate.
export const ANSWERS = [
  {
    value: 'personsInNeed',
    label: 'Elle donne des repas, aide à se loger ou soigne gratuitement des personnes en difficulté',
  },
  { value: 'domesticViolence', label: 'Elle accompagne gratuitement des victimes de violences domestiques' },
  { value: 'politicalParty', label: "C'est un parti politique" },
  { value: 'generalInterest', label: 'Autre chose' },
  { value: 'unknown', label: 'Je ne sais pas' },
] as const

export type Answer = (typeof ANSWERS)[number]['value']

export type CheckForm = { organization: string; amount: string; date: string; answer: Answer | ''; european: boolean }

export type FormErrors = Partial<Record<keyof CheckForm, string>>

const isAnswer = (value: string): value is Answer => ANSWERS.some((answer) => answer.value === value)

// A rare kind read on the receipt (religious heritage, Mayotte…) is not a choice: « Autre chose » keeps it.
function answerOf({ kind, kindToConfirm }: StoredReceipt['fields']): Answer | '' {
  if (!kind) return ''
  if (kindToConfirm && kind === 'generalInterest') return 'unknown'
  return isAnswer(kind) ? kind : 'generalInterest'
}

export const toForm = ({ fields }: StoredReceipt): CheckForm => ({
  organization: fields.organization ?? '',
  amount: fields.amountCents === undefined ? '' : formatAmountInput(fields.amountCents),
  date: fields.date ?? '',
  answer: answerOf(fields),
  european: fields.european ?? false,
})

const DATE = /^\d{4}-\d{2}-\d{2}$/u

// A kind the question does not offer (religious heritage, Mayotte…) stays as it was read.
function kindOf(answer: Answer, read: DonationKind | undefined): DonationKind {
  if (answer === 'unknown') return 'generalInterest'
  if (answer === 'generalInterest' && read && !isAnswer(read)) return read
  return answer
}

export function checkForm(form: CheckForm, draft: StoredReceipt): { receipt: Receipt } | { errors: FormErrors } {
  const errors: FormErrors = {}
  const amountCents = parseEuros(form.amount)
  if (!form.organization.trim()) errors.organization = "Écris le nom de l'organisme."
  if (amountCents === undefined || amountCents <= 0) errors.amount = 'Écris le montant du don, par exemple 50 ou 12,50.'
  if (!DATE.test(form.date) || Number.isNaN(Date.parse(form.date))) errors.date = 'Choisis la date du don.'
  if (!form.answer) errors.answer = 'Choisis une réponse, même « Je ne sais pas ».'
  if (Object.keys(errors).length > 0 || amountCents === undefined || !form.answer) return { errors }
  const receipt: Receipt = {
    id: draft.id,
    organization: form.organization.trim(),
    amountCents,
    date: form.date,
    kind: kindOf(form.answer, draft.fields.kind),
    kindToConfirm: form.answer === 'unknown',
    european: form.european,
  }
  if (draft.fields.number) receipt.number = draft.fields.number
  return { receipt }
}
