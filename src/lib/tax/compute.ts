import type { BoxPeriod, Donation, TaxYearRules } from './types.ts'

export type BoxAmount = { box: string; amountCents: number }

export type TaxYearResult = {
  boxes: BoxAmount[] // what to write in each box: the sum of the donations, ceilings are applied by the tax office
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
