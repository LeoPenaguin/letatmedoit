import { computeTaxYear, type TaxYearResult } from '#lib/tax/compute.ts'
import { claimDeadline, declarationDeadline, rulesFor } from '#lib/tax/rules/index.ts'
import { taxYearStatus, type TaxYearStatus } from '#lib/tax/status.ts'
import { formatDate } from '#lib/format.ts'
import type { Receipt } from './store.ts'

export type YearRecap = {
  taxYear: number
  totalCents: number
  status: TaxYearStatus
  result?: TaxYearResult // none for a year without rules (past its claim deadline)
  message: string
  receipts: Receipt[] // most recent first
}

function statusMessage(taxYear: number, status: TaxYearStatus): string {
  switch (status) {
    case 'ongoing':
      return `Dons à déclarer au printemps ${String(taxYear + 1)}.`
    case 'toDeclare':
      return `À déclarer avant le ${formatDate(declarationDeadline(taxYear))}.`
    case 'declared':
      return 'Déclaré. Garde tes reçus en cas de contrôle.'
    case 'claimable':
      return `Pas encore déclaré ? Tu peux encore le réclamer jusqu'au ${formatDate(claimDeadline(taxYear))}.`
    case 'tooLate':
      return 'Le délai est dépassé pour cette année. Tes reçus restent ici, en archive.'
  }
}

// One recap per year of donation, most recent first.
export function recapByYear(receipts: Receipt[], declaredYears: number[], todayDate: string): YearRecap[] {
  const years = [...new Set(receipts.map((receipt) => Number(receipt.date.slice(0, 4))))].sort(
    (first, second) => second - first,
  )
  return years.map((taxYear) => {
    const donations = receipts
      .filter((receipt) => receipt.date.startsWith(`${String(taxYear)}-`))
      .sort((first, second) => second.date.localeCompare(first.date))
    const rules = rulesFor(taxYear)
    const status = taxYearStatus(taxYear, todayDate, declaredYears.includes(taxYear))
    return {
      taxYear,
      totalCents: donations.reduce((total, donation) => total + donation.amountCents, 0),
      status,
      result: rules && computeTaxYear(donations, rules),
      message: statusMessage(taxYear, status),
      receipts: donations,
    }
  })
}
