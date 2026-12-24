import type { Receipt } from '../receipts/receipt.ts'
import { computeTaxYear, type TaxYearResult } from './compute.ts'
import { rulesFor } from './rules/index.ts'
import { type TaxYearStatus, taxYearStatus } from './status.ts'
import type { TaxYearRules } from './types.ts'

// No result when the app has no rules for the year: it says nothing it could get wrong.
export type YearSummary = {
  taxYear: number
  status: TaxYearStatus
  rules?: TaxYearRules
  result?: TaxYearResult
  receipts: Receipt[] // newest first
}

// The years the State still owes something for, once the person declares or claims.
const OWING = new Set<TaxYearStatus>(['ongoing', 'toDeclare', 'correctOnline', 'claimable'])

// ponytail: no taxable income yet (#56), so the 20 % limit is not applied and a very large gift is overestimated.
export function summarizeYears(receipts: Receipt[], today: string, declared: ReadonlySet<number>): YearSummary[] {
  const years = Map.groupBy(receipts, (receipt) => Number(receipt.date.slice(0, 4)))
  return [...years]
    .sort(([first], [second]) => second - first)
    .map(([taxYear, ofYear]) => {
      const rules = rulesFor(taxYear)
      return {
        taxYear,
        status: taxYearStatus(taxYear, rules, today, declared.has(taxYear)),
        rules,
        result: rules && computeTaxYear(ofYear, rules),
        receipts: ofYear.toSorted((first, second) => second.date.localeCompare(first.date)),
      }
    })
}

export const owedCents = (years: YearSummary[]) =>
  years.filter((year) => OWING.has(year.status)).reduce((total, year) => total + (year.result?.reductionCents ?? 0), 0)

export const isOwing = (year: YearSummary) => OWING.has(year.status)
