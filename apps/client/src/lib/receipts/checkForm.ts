import { formatAmountInput, formatDateInput, parseEuros } from '@letatmedoit/core/format/format.ts'
import { parseFrenchDate } from '@letatmedoit/core/parsing/parseDate.ts'
import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import type { DonationKind } from '@letatmedoit/core/tax/kinds.ts'
import type { StoredReceipt } from '#lib/storage/receiptStore.ts'

// The answers to « Que fait surtout cette association ? ». « Je ne sais pas » counts at the most prudent rate.
// detail: said under the question, since the rate depends on it.
export const ANSWERS: readonly { value: Answer; label: string; detail?: string }[] = [
  {
    value: 'personsInNeed',
    label: 'Repas, logement ou soins gratuits',
    detail: 'Gratuits, pour des personnes en difficulté.',
  },
  {
    value: 'domesticViolence',
    label: 'Aide aux victimes de violences',
    detail: 'Des violences domestiques, avec un accompagnement gratuit.',
  },
  { value: 'politicalParty', label: 'Un parti politique' },
  { value: 'generalInterest', label: 'Autre chose' },
  { value: 'unknown', label: 'Je ne sais pas' },
]

export type Answer = 'personsInNeed' | 'domesticViolence' | 'politicalParty' | 'generalInterest' | 'unknown'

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
  date: fields.date ? formatDateInput(fields.date) : '',
  answer: answerOf(fields),
  european: fields.european ?? false,
})

// A kind the question does not offer (religious heritage, Mayotte…) stays as it was read.
function kindOf(answer: Answer, read: DonationKind | undefined): DonationKind {
  if (answer === 'unknown') return 'generalInterest'
  if (answer === 'generalInterest' && read && !isAnswer(read)) return read
  return answer
}

export function checkForm(form: CheckForm, draft: StoredReceipt): { receipt: Receipt } | { errors: FormErrors } {
  const errors: FormErrors = {}
  const amountCents = parseEuros(form.amount)
  const date = parseFrenchDate(form.date)
  if (!form.organization.trim()) errors.organization = "Écrivez le nom de l'organisme."
  if (amountCents === undefined || amountCents <= 0)
    errors.amount = 'Écrivez le montant du don, par exemple 50 ou 12,50.'
  if (!date) errors.date = 'Écrivez la date du don, par exemple 12/03/2025.'
  if (!form.answer) errors.answer = 'Choisissez une réponse, même « Je ne sais pas ».'
  if (Object.keys(errors).length > 0 || amountCents === undefined || !date || !form.answer) return { errors }
  const receipt: Receipt = {
    id: draft.id,
    organization: form.organization.trim(),
    amountCents,
    date,
    kind: kindOf(form.answer, draft.fields.kind),
    kindToConfirm: form.answer === 'unknown',
    european: form.european,
  }
  if (draft.fields.number) receipt.number = draft.fields.number
  return { receipt }
}

const EMPTY = 'Pas trouvé sur le reçu, à remplir'

// What the reading left open, until the person fills or changes it. Nothing for a donation typed by hand.
export function doubtsOf(form: CheckForm, draft: StoredReceipt): FormErrors {
  if (!draft.originalExtension) return {}
  const doubts: FormErrors = {}
  if (!form.organization) doubts.organization = EMPTY
  if (!form.amount) doubts.amount = EMPTY
  if (!form.date) doubts.date = EMPTY
  const { answer } = toForm(draft)
  if (form.answer === '' || (draft.fields.kindToConfirm && form.answer === answer)) {
    const clue = draft.reading?.kind?.clue
    doubts.answer = clue ? `À confirmer, choisi d'après « ${clue} »` : 'Le reçu ne le dit pas, à confirmer'
  }
  return doubts
}

// Whether the person has something to fill or to confirm before a draft can be kept.
export const hasQuestion = (draft: StoredReceipt) =>
  'errors' in checkForm(toForm(draft), draft) || draft.fields.kindToConfirm === true
