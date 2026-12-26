import { formatDate } from '@letatmedoit/core/format/format.ts'
import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
import type { StoredReceipt } from '#lib/storage/receiptStore.ts'

// What a year is waiting for, in a word and in a sentence with its deadline.
export function yearText({ taxYear, status, rules }: YearSummary): { short: string; long: string } {
  const spring = String(rules?.declaredIn ?? taxYear + 1)
  const until = (date: string) => `Vous avez jusqu'au ${formatDate(date)}.`
  switch (status) {
    case 'ongoing':
      return { short: 'À déclarer', long: `À déclarer au printemps ${spring}. Rien à faire avant.` }
    case 'toDeclare': {
      const deadline = rules?.declarationDeadline?.date
      return {
        short: 'À déclarer',
        long: deadline ? `À déclarer. ${until(deadline)}` : `À déclarer au printemps ${spring}.`,
      }
    }
    case 'correctOnline':
      return {
        short: 'À ajouter',
        long: `À ajouter en corrigeant votre déclaration en ligne. ${rules?.onlineCorrection ? until(rules.onlineCorrection.to) : ''}`.trim(),
      }
    case 'claimable':
      return { short: 'À réclamer', long: `À réclamer. ${rules ? until(rules.claimDeadline.date) : ''}`.trim() }
    case 'tooLate':
      return {
        short: 'Trop tard',
        long: `Trop tard. Le délai a pris fin le ${rules ? formatDate(rules.claimDeadline.date) : ''}.`,
      }
    case 'declared':
      return { short: 'Déclaré', long: "Déclarés. C'est terminé." }
    case 'rulesToUpdate':
      return {
        short: 'Sans règles',
        long: `Les règles de ${String(taxYear)} ne sont pas dans l'appli : rien ne peut être calculé.`,
      }
  }
}

// A receipt saved after the check has all its fields; anything else is left out, never guessed.
export function toReceipt({ id, fields }: StoredReceipt): Receipt | undefined {
  const { organization, amountCents, date, kind, kindToConfirm, european, number } = fields
  if (organization === undefined || amountCents === undefined || date === undefined || kind === undefined)
    return undefined
  const receipt: Receipt = {
    id,
    organization,
    amountCents,
    date,
    kind,
    kindToConfirm: kindToConfirm ?? false,
    european: european ?? false,
  }
  if (number) receipt.number = number
  return receipt
}
