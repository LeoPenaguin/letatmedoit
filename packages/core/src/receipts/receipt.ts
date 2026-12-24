import type { DonationKind } from '../tax/kinds.ts'

// A donation as the person checked it on its receipt.
export type Receipt = {
  id: string
  organization: string
  amountCents: number
  date: string // YYYY-MM-DD, the payment date written on the receipt
  kind: DonationKind
  // The person answered « Je ne sais pas »: counted at the most prudent rate until the charity confirms.
  kindToConfirm: boolean
  european: boolean // a body based in another state of the EU or the EEA, approved in France
  number?: string // the receipt number when it was read, to spot duplicates
}
