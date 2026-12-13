import { claimDeadline, rulesFor } from './rules/index.ts'

// Where a tax year stands, for donations paid that year:
// - ongoing: the year is not over, its donations are declared next spring;
// - toDeclare: the spring declaration is open or still to come;
// - declared: the person said they declared these donations (the site cannot know otherwise);
// - claimable: not declared, the deadline has passed, a claim is still possible;
// - tooLate: the claim deadline has passed too.
export type TaxYearStatus = 'ongoing' | 'toDeclare' | 'declared' | 'claimable' | 'tooLate'

// today: YYYY-MM-DD, in the person's own time zone.
export function taxYearStatus(taxYear: number, today: string, declared: boolean): TaxYearStatus {
  if (today <= `${String(taxYear)}-12-31`) return 'ongoing'
  if (declared) return 'declared'
  // Years without rules are past their claim deadline: no declaration date to wait for.
  const declarationDeadline = rulesFor(taxYear)?.declarationDeadline ?? ''
  if (today <= declarationDeadline) return 'toDeclare'
  if (today <= claimDeadline(taxYear)) return 'claimable'
  return 'tooLate'
}
