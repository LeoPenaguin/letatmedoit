import type { YearSummary } from './years.ts'

// What the person declared, kept as it was: a later change of the rules never rewrites it.
export type Declaration = {
  taxYear: number
  declaredOn: string // YYYY-MM-DD
  rulesVersion: string
  boxes: { box: string; amountCents: number }[]
  reductionCents: number
}

// Undefined for a year the app cannot compute: nothing to remember.
export const declarationOf = ({ taxYear, rules, result }: YearSummary, today: string): Declaration | undefined =>
  rules &&
  result && {
    taxYear,
    declaredOn: today,
    rulesVersion: rules.version,
    boxes: result.boxes,
    reductionCents: result.reductionCents,
  }

export type BoxGap = { box: string; declaredCents: number; nowCents: number }

// The boxes whose amount changed since the declaration: new rules, or a receipt added or removed since.
export function declarationGap(declaration: Declaration, { result }: YearSummary): BoxGap[] {
  const now = new Map(result?.boxes.map(({ box, amountCents }) => [box, amountCents]))
  const declared = new Map(declaration.boxes.map(({ box, amountCents }) => [box, amountCents]))
  return [...new Set([...declared.keys(), ...now.keys()])]
    .sort()
    .map((box) => ({ box, declaredCents: declared.get(box) ?? 0, nowCents: now.get(box) ?? 0 }))
    .filter(({ declaredCents, nowCents }) => declaredCents !== nowCents)
}
