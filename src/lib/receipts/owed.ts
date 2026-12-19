// What the State owes: what was given in the years that can still be declared or claimed, the tax reduction it brings,
// and the deadline that comes first. Each year says its own reduction in its section: here, only the total.
import type { TaxYearResult } from '#lib/tax/compute.ts'
import { claimDeadline, declarationDeadline } from '#lib/tax/rules/index.ts'
import type { TaxYearStatus } from '#lib/tax/status.ts'
import type { YearRecap } from './recap.ts'

export type OwedSummary = {
  givenCents: number
  totalCents: number
  urgent?: { taxYear: number; status: TaxYearStatus; countdown: string } // the open year whose deadline comes first
}

const OPEN: TaxYearStatus[] = ['ongoing', 'toDeclare', 'claimable']

const deadlineOf = ({ taxYear, status }: { taxYear: number; status: TaxYearStatus }) =>
  status === 'claimable' ? claimDeadline(taxYear) : declarationDeadline(taxYear)

function findUrgent(recaps: YearRecap[]): OwedSummary['urgent'] {
  return recaps
    .flatMap(({ taxYear, status, countdown }) => (countdown ? [{ taxYear, status, countdown }] : []))
    .toSorted((one, other) => deadlineOf(one).localeCompare(deadlineOf(other)))
    .at(0)
}

// Undefined when no year is left to declare or claim.
export function owedSummary(recaps: YearRecap[]): OwedSummary | undefined {
  const open = recaps.filter(
    (recap): recap is YearRecap & { result: TaxYearResult } => Boolean(recap.result) && OPEN.includes(recap.status),
  )
  if (!open.length) return undefined
  return {
    givenCents: open.reduce((total, { totalCents }) => total + totalCents, 0),
    totalCents: open.reduce((total, { result }) => total + result.reductionCents, 0),
    urgent: findUrgent(open),
  }
}
