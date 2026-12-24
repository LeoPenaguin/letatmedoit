import type { TaxYearRules } from './types.ts'

export type TaxYearStatus =
  | 'ongoing' // the year is not over: more donations may come
  | 'rulesToUpdate' // no rules for this year: the app says nothing it could get wrong
  | 'toDeclare'
  | 'correctOnline' // past the deadline, the online correction service is open
  | 'claimable'
  | 'tooLate'
  | 'declared'

// Dates are YYYY-MM-DD, so they compare as text.
export const taxYearStatus = (
  taxYear: number,
  rules: TaxYearRules | undefined,
  today: string,
  declared: boolean,
): TaxYearStatus => {
  if (declared) return 'declared'
  if (today <= `${String(taxYear)}-12-31`) return 'ongoing'
  if (!rules) return 'rulesToUpdate'
  // Before the deadline is announced, it is the spring of the declaration: still time to declare.
  if (today <= (rules.declarationDeadline?.date ?? `${String(rules.declaredIn)}-12-31`)) return 'toDeclare'
  const correction = rules.onlineCorrection
  if (correction && correction.from <= today && today <= correction.to) return 'correctOnline'
  return today <= rules.claimDeadline.date ? 'claimable' : 'tooLate'
}
