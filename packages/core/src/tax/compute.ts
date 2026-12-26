import type { DonationKind } from './kinds.ts'
import type { Scheme, TaxYearRules } from './types.ts'

export type Donation = { kind: DonationKind; european: boolean; amountCents: number; date: string }

export type TaxYearResult = {
  boxes: { box: string; amountCents: number }[] // what to write, each total rounded to the euro
  reductionCents: number
  carryOverCents: number // over 20 % of the income, carried over to the next five years
  uncomputed: Donation[] // no rule for this kind on this date: the app keeps the receipt and says it cannot compute yet
}

export const schemeOf = (donation: Donation, rules: TaxYearRules): Scheme | undefined =>
  rules.schemes.find(
    (scheme) =>
      scheme.kind === donation.kind &&
      scheme.european === donation.european &&
      scheme.from <= donation.date &&
      donation.date <= scheme.to,
  )

// What one donation gives back at its own rate, before the ceilings and the rounding, which only count for a whole year.
export const donationReduction = (donation: Donation, rules: TaxYearRules): number | undefined => {
  const scheme = schemeOf(donation, rules)
  return scheme && Math.round((donation.amountCents * scheme.ratePercent) / 100)
}

// The tax form takes whole euros: each box total is rounded once, and everything after is computed from it.
const toEuro = (cents: number) => Math.round(cents / 100) * 100

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0)

const declaredBoxes = (donations: Donation[], rules: TaxYearRules) => {
  const totals = new Map<string, { amountCents: number; ratePercent: number }>()
  const uncomputed: Donation[] = []
  for (const donation of donations) {
    const scheme = schemeOf(donation, rules)
    if (!scheme) uncomputed.push(donation)
    else {
      const amountCents = (totals.get(scheme.box)?.amountCents ?? 0) + donation.amountCents
      totals.set(scheme.box, { amountCents, ratePercent: scheme.ratePercent })
    }
  }
  const boxes = [...totals].map(([box, total]) => ({ box, ...total, amountCents: toEuro(total.amountCents) }))
  return { boxes: boxes.sort((first, second) => first.box.localeCompare(second.box)), uncomputed }
}

type Retained = { box: string; amountCents: number; ratePercent: number }

// Ceilings nest, so the smaller ones apply first; what a ceiling cuts falls back to the general rate.
const applyCeilings = (retained: Retained[], rules: TaxYearRules) => {
  let excessCents = 0
  for (const ceiling of [...rules.ceilings].sort((first, second) => first.boxes.length - second.boxes.length)) {
    const capped = retained.filter(({ box }) => ceiling.boxes.includes(box))
    let over = sum(capped.map(({ amountCents }) => amountCents)) - ceiling.amountCents
    for (const item of capped) {
      const cut = Math.min(Math.max(over, 0), item.amountCents)
      item.amountCents -= cut
      over -= cut
      excessCents += cut
    }
  }
  return excessCents
}

export const computeTaxYear = (
  donations: Donation[],
  rules: TaxYearRules,
  taxableIncomeCents = Number.POSITIVE_INFINITY,
): TaxYearResult => {
  const { boxes, uncomputed } = declaredBoxes(donations, rules)
  const partyBoxes = new Set(
    rules.schemes.filter((scheme) => scheme.kind === 'politicalParty').map((scheme) => scheme.box),
  )
  const higher = boxes.filter(({ ratePercent }) => ratePercent !== rules.general.ratePercent).map((box) => ({ ...box }))
  const excessCents = applyCeilings(higher, rules)
  const higherReduction = sum(higher.map(({ amountCents, ratePercent }) => (amountCents * ratePercent) / 100))
  const amountsOf = (keep: (box: string) => boolean) =>
    sum(boxes.filter(({ box }) => keep(box)).map(({ amountCents }) => amountCents))
  const general = amountsOf((box) => !higher.some((item) => item.box === box) && !partyBoxes.has(box))
  const parties = Math.min(
    amountsOf((box) => partyBoxes.has(box)),
    rules.partyCeiling.amountCents,
  )
  const pool = general + excessCents + parties
  const retained = Math.min(pool, (taxableIncomeCents * rules.general.incomeLimitPercent) / 100)
  return {
    boxes: boxes.map(({ box, amountCents }) => ({ box, amountCents })),
    reductionCents: Math.round(higherReduction + (retained * rules.general.ratePercent) / 100),
    carryOverCents: Math.round(pool - retained),
    uncomputed,
  }
}
