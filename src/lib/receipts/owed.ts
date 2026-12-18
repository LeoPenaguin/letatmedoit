// What the State owes: the tax reduction of each year that can still be declared or claimed, and their total.
// A declared year is listed apart, out of the total: its money is already on its way.
import { claimDeadline, declarationDeadline } from '#lib/tax/rules/index.ts'
import type { TaxYearStatus } from '#lib/tax/status.ts'
import type { YearRecap } from './recap.ts'

export type OwedYear = { taxYear: number; status: TaxYearStatus; boxes: string[]; reductionCents: number }

export type OwedSummary = {
  years: OwedYear[] // most recent first, like the recap
  totalCents: number // of the open years only
  urgent?: { taxYear: number; status: TaxYearStatus; countdown: string } // the open year whose deadline comes first
}

const OPEN: TaxYearStatus[] = ['ongoing', 'toDeclare', 'claimable']
const SHOWN: TaxYearStatus[] = [...OPEN, 'declared']

const deadlineOf = ({ taxYear, status }: { taxYear: number; status: TaxYearStatus }) =>
  status === 'claimable' ? claimDeadline(taxYear) : declarationDeadline(taxYear)

function findUrgent(recaps: YearRecap[]): OwedSummary['urgent'] {
  return recaps
    .flatMap(({ taxYear, status, countdown }) => (countdown ? [{ taxYear, status, countdown }] : []))
    .toSorted((one, other) => deadlineOf(one).localeCompare(deadlineOf(other)))
    .at(0)
}

// Undefined when there is nothing to show: no year with a reduction left to get or already asked for.
export function owedSummary(recaps: YearRecap[]): OwedSummary | undefined {
  const years = recaps.flatMap(({ taxYear, status, result }) =>
    result && SHOWN.includes(status)
      ? [{ taxYear, status, boxes: result.boxes.map(({ box }) => box), reductionCents: result.reductionCents }]
      : [],
  )
  if (!years.length) return undefined
  const open = years.filter(({ status }) => OPEN.includes(status))
  return {
    years,
    totalCents: open.reduce((total, { reductionCents }) => total + reductionCents, 0),
    urgent: findUrgent(recaps.filter(({ status }) => OPEN.includes(status))),
  }
}
