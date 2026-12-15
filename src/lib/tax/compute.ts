import type { BoxPeriod, Donation, TaxYearRules } from './types.ts'

export type BoxAmount = { box: string; amountCents: number }

export type TaxYearResult = {
  // What to write in each box: the full sum of the donations. The excess over a 75 % ceiling is not copied into the
  // general-interest box: « l'excédent est automatiquement ajouté aux sommes inscrites ligne 7UF » (Brochure pratique
  // IR 2026, 2042 RICI, dons).
  boxes: BoxAmount[]
  reductionCents: number // estimate
  carryOverCents: number // general-interest base above the income limit, usable over the next 5 years
}

const sum = (donations: Donation[]) => donations.reduce((total, donation) => total + donation.amountCents, 0)

const percentOf = (amountCents: number, percent: number) => Math.round((amountCents * percent) / 100)

function periodOf(donation: Donation, periods: BoxPeriod[]): BoxPeriod {
  const period = periods.find(({ from, to }) => from <= donation.date && donation.date <= to)
  if (!period) throw new Error(`No box for a donation paid on ${donation.date}`)
  return period
}

// The box a single donation goes in, before any ceiling: what to show next to its receipt.
export function boxOf(donation: Donation, rules: TaxYearRules): string {
  if (donation.kind === 'generalInterest') return rules.generalInterest.box
  return periodOf(donation, rules.personsInNeed.periods).box
}

// taxableIncomeCents: without it, the 20 % income limit is not applied (the estimate may then be too high).
export function computeTaxYear(donations: Donation[], rules: TaxYearRules, taxableIncomeCents?: number): TaxYearResult {
  const { generalInterest, personsInNeed } = rules
  const generalInterestDonations = donations.filter((donation) => donation.kind === 'generalInterest')
  const personsInNeedDonations = donations.filter((donation) => donation.kind === 'personsInNeed')

  const personsInNeedBoxes = personsInNeed.periods
    .map((period) => ({
      period,
      amountCents: sum(
        personsInNeedDonations.filter((donation) => periodOf(donation, personsInNeed.periods) === period),
      ),
    }))
    .filter(({ amountCents }) => amountCents > 0)
  // Ceiling of each period, then over the whole year; the excess falls under the general-interest rate.
  const withinPeriodCeilings = personsInNeedBoxes.reduce(
    (total, { period, amountCents }) => total + Math.min(amountCents, period.ceilingCents ?? amountCents),
    0,
  )
  const atHigherRateCents = Math.min(withinPeriodCeilings, personsInNeed.ceilingCents)
  const generalInterestBaseCents = sum(generalInterestDonations) + sum(personsInNeedDonations) - atHigherRateCents

  const incomeLimitCents =
    taxableIncomeCents === undefined ? Infinity : percentOf(taxableIncomeCents, generalInterest.incomeLimitPercent)
  const atGeneralRateCents = Math.min(generalInterestBaseCents, incomeLimitCents)

  const generalInterestBox = { box: generalInterest.box, amountCents: sum(generalInterestDonations) }
  return {
    boxes: [
      ...personsInNeedBoxes.map(({ period, amountCents }) => ({ box: period.box, amountCents })),
      ...(generalInterestBox.amountCents > 0 ? [generalInterestBox] : []),
    ],
    reductionCents:
      percentOf(atHigherRateCents, personsInNeed.ratePercent) +
      percentOf(atGeneralRateCents, generalInterest.ratePercent),
    carryOverCents: generalInterestBaseCents - atGeneralRateCents,
  }
}
