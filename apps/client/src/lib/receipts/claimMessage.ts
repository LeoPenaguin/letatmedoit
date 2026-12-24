import { formatDate, formatEuros } from '@letatmedoit/core/format/format.ts'
import type { YearSummary } from '@letatmedoit/core/tax/years.ts'

// Facts only, no article of law: the years, the boxes and amounts, and each donation, which the tax office may ask for.
export function claimMessage({ taxYear, rules, result, receipts }: YearSummary) {
  const spring = String(rules?.declaredIn ?? taxYear + 1)
  const boxes = (result?.boxes ?? []).map(({ box, amountCents }) => `- case ${box} : ${formatEuros(amountCents)}`)
  const gifts = receipts.map(
    ({ organization, date, amountCents }) => `- ${organization}, ${formatDate(date)}, ${formatEuros(amountCents)}`,
  )
  return [
    'Bonjour,',
    `J'ai oublié de déclarer des dons faits en ${String(taxYear)} dans ma déclaration de revenus de ${spring}. Pouvez-vous les prendre en compte ?`,
    ['Les montants à ajouter :', ...boxes].join('\n'),
    ['Les dons :', ...gifts].join('\n'),
    'Les reçus sont en pièces jointes.',
    'Merci !',
  ].join('\n\n')
}
