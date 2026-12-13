// Kinds of donation the calculation knows. Political parties (7UH), religious heritage (7UJ), Mayotte (7UO),
// European bodies (7VA, 7VC) and domestic-violence bodies are not handled yet: see TODO.md.
export type DonationKind = 'generalInterest' | 'personsInNeed'

export type Donation = {
  kind: DonationKind
  amountCents: number
  date: string // YYYY-MM-DD, the payment date written on the receipt
}

// A declaration box for donations paid between two dates (inclusive), with an optional ceiling of its own.
export type BoxPeriod = {
  box: string
  from: string // YYYY-MM-DD
  to: string // YYYY-MM-DD
  ceilingCents?: number
}

export type TaxYearRules = {
  taxYear: number // the year the donations were paid, declared the next spring
  // Boxes and deadline still unpublished for this year (they come out in April of the next year): they are a guess.
  provisional: boolean
  // Last day to file online the next spring, in the last group of départements: nobody is late before it.
  declarationDeadline: string // YYYY-MM-DD
  generalInterest: {
    box: string
    ratePercent: number
    incomeLimitPercent: number // of the taxable income; the excess is carried over to the next 5 years
  }
  personsInNeed: {
    ratePercent: number
    ceilingCents: number // over the whole year; the excess falls under the general-interest rate
    periods: BoxPeriod[]
  }
}
