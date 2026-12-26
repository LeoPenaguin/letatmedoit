import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import { schemeOf } from '@letatmedoit/core/tax/compute.ts'
import type { Scheme, Source, TaxYearRules } from '@letatmedoit/core/tax/types.ts'
import type { YearSummary } from '@letatmedoit/core/tax/years.ts'

// Each box to fill, with its donations and the rules behind it for « Pourquoi ? ».
export type BoxToFill = { box: string; amountCents: number; schemes: Scheme[]; receipts: Receipt[] }

export function boxesToFill({ receipts, rules, result }: YearSummary): BoxToFill[] {
  if (!rules || !result) return []
  const used = receipts.map((receipt) => ({ receipt, scheme: schemeOf(receipt, rules) }))
  return result.boxes.map(({ box, amountCents }) => {
    const inBox = used.filter(({ scheme }) => scheme?.box === box)
    const schemes = inBox.map(({ scheme }) => scheme).filter((scheme) => scheme !== undefined)
    return { box, amountCents, schemes: [...new Set(schemes)], receipts: inBox.map(({ receipt }) => receipt) }
  })
}

// The provisional sources behind what this year shows: the person is told, with the day they were checked.
export function provisionalSources(year: YearSummary): Source[] {
  if (!year.rules) return []
  const sources = [
    year.rules.guide.source,
    ...boxesToFill(year).flatMap(({ schemes }) => schemes.map(({ source }) => source)),
  ]
  return [...new Set(sources)].filter(({ status }) => status === 'provisional')
}

// What the tax form takes: whole euros, without a sign or a space.
export const toCopy = (amountCents: number) => String(Math.round(amountCents / 100))

// Whether a year's rules are final, and the last day they were checked against the official sources.
export function rulesState(rules: TaxYearRules) {
  const sources = [
    rules.guide.source,
    rules.general.source,
    rules.partyCeiling.source,
    rules.claimDeadline.source,
    ...rules.schemes.map(({ source }) => source),
    ...rules.ceilings.map(({ source }) => source),
  ]
  return {
    provisional: sources.some(({ status }) => status === 'provisional'),
    checkedOn:
      sources
        .map(({ checkedOn }) => checkedOn)
        .toSorted()
        .at(-1) ?? '',
  }
}
