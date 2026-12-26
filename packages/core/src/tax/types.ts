import type { DonationKind } from './kinds.ts'

// Where a value comes from: every rule carries its proof.
export type Source = {
  url: string
  checkedOn: string // YYYY-MM-DD, the day the value was read again on the official source
  // provisional: the official form is not out yet, or the source could not be read again.
  status: 'confirmed' | 'provisional'
  note?: string
}

// How a donation of one kind, paid between two dates (inclusive), counts.
export type Scheme = {
  kind: DonationKind
  european: boolean // to a body based in another state of the EU or the EEA, approved in France
  from: string // YYYY-MM-DD
  to: string // YYYY-MM-DD
  box: string
  ratePercent: number
  explanation: string // for the « Pourquoi ? » of the app, in plain French
  source: Source
}

// A ceiling over the donations of some boxes, at their rate; the excess counts at the general rate. Ceilings either
// nest or do not touch: 2025 had 1 000 € for 7UD and 7VA, inside 2 000 € for 7UD, 7VA, 7UQ and 7VM.
export type Ceiling = { boxes: string[]; amountCents: number; source: Source }

export type Dated = { date: string; source: Source } // YYYY-MM-DD

// One thing to do, in plain French and with the words of the tax site. needs: what the app gives beside it.
export type Step = { text: string; needs?: 'site' | 'message' | 'receipts' }

export type Guide = {
  declare: Step[]
  correctOnline: Step[]
  claim: Step[]
  proofs: string // what to keep or show, and how long
  source: Source
}

export type TaxYearRules = {
  taxYear: number // the year the donations were paid
  declaredIn: number // the spring they are declared: always the next year, written to never mix them up
  version: string // changes with every correction, kept with what the person declared
  // The online declaration closes on this day in the last group of départements. None while it is not announced.
  declarationDeadline?: Dated
  onlineCorrection?: { from: string; to: string; source: Source } // the summer service, for the last declaration
  claimDeadline: Dated
  general: { ratePercent: number; incomeLimitPercent: number; source: Source } // the rate an excess falls back to
  // Parties: within the general rate and income limit, under a ceiling of their own per household; the excess is lost.
  partyCeiling: { amountCents: number; source: Source }
  schemes: Scheme[]
  ceilings: Ceiling[]
  guide: Guide
}
