import type { TaxYearRules } from '#lib/tax/types.ts'
import { rules2023 } from './2023.ts'
import { rules2024 } from './2024.ts'
import { rules2025 } from './2025.ts'
import { rules2026 } from './2026.ts'

// A new year adds a file and a line here; the files of past years never change.
const RULES = new Map([rules2023, rules2024, rules2025, rules2026].map((rules) => [rules.taxYear, rules]))

export function rulesFor(taxYear: number): TaxYearRules | undefined {
  return RULES.get(taxYear)
}

// Empty for a year without rules: those are past their claim deadline, there is no declaration to wait for.
export function declarationDeadline(taxYear: number): string {
  return rulesFor(taxYear)?.declarationDeadline ?? ''
}

// A claim is possible until 31 December of the second year after the tax is collected (the year after the
// donations): donations of 2023 can be claimed until 31 December 2026.
// LPF art. R*196-1. https://www.impots.gouv.fr/particulier/delais-de-reclamation
const CLAIM_YEARS_AFTER_TAX_YEAR = 3

export function claimDeadline(taxYear: number): string {
  return `${String(taxYear + CLAIM_YEARS_AFTER_TAX_YEAR)}-12-31`
}

// The online correction of the last declaration opens each summer, its dates announced every year
// (29 July to 30 November 2026). Inside the months it was always open, it is the simpler way; outside,
// a claim through the secure messaging always works until the claim deadline.
// https://www.impots.gouv.fr/particulier/questions/je-veux-corriger-la-declaration-que-jai-deja-deposee-comment-proceder
const ONLINE_CORRECTION_MONTHS = { from: '08', to: '11' }

export function canCorrectOnline(taxYear: number, today: string): boolean {
  const month = today.slice(5, 7)
  return (
    today.startsWith(`${String(taxYear + 1)}-`) &&
    month >= ONLINE_CORRECTION_MONTHS.from &&
    month <= ONLINE_CORRECTION_MONTHS.to
  )
}
