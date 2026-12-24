import { formatEuros } from '@letatmedoit/core/format/format.ts'
import { computeTaxYear } from '@letatmedoit/core/tax/compute.ts'
import { rulesFor } from '@letatmedoit/core/tax/rules/index.ts'

// The fictitious example of the home page, computed with the app's own rules at build time: never a figure by hand.
const TAX_YEAR = 2025
const GIFTS = [
  { label: "à une association d'aide alimentaire", kind: 'personsInNeed', amountCents: 12_000, date: '2025-03-14' },
  { label: 'à une association de quartier', kind: 'generalInterest', amountCents: 5_000, date: '2025-10-02' },
] as const

export function example() {
  const rules = rulesFor(TAX_YEAR)
  if (!rules) throw new Error(`no rules for ${String(TAX_YEAR)}`)
  const result = computeTaxYear(
    GIFTS.map(({ kind, amountCents, date }) => ({ kind, amountCents, date, european: false })),
    rules,
  )
  return {
    taxYear: TAX_YEAR,
    gifts: GIFTS.map(({ label, amountCents }) => `${formatEuros(amountCents)} ${label}`),
    boxes: result.boxes.map(({ box, amountCents }) => ({ box, amount: String(Math.round(amountCents / 100)) })),
    reduction: formatEuros(result.reductionCents),
  }
}
