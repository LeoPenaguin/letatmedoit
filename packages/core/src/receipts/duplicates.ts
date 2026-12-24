import type { Receipt } from './receipt.ts'

// A checked receipt, or a draft with what was read of it.
export type Candidate = Pick<Receipt, 'id'> & Partial<Pick<Receipt, 'organization' | 'amountCents' | 'date' | 'number'>>

const normalize = (text: string) => text.trim().toLocaleLowerCase('fr-FR')

// The same receipt twice: same number and amount (and date, when both are read) when both numbers were read, otherwise same organization, amount
// and date. Two real donations can match the second rule (a monthly gift of the same amount on the same day is
// unlikely): the person is asked, never blocked. Nothing is compared that was not read.
function isSameReceipt(first: Candidate, second: Candidate) {
  if (first.amountCents === undefined || first.amountCents !== second.amountCents) return false
  // A summary receipt gives the same number to each of its gifts: two dates read and different mean two gifts.
  if (first.number && second.number)
    return first.number === second.number && (!first.date || !second.date || first.date === second.date)
  if (!first.date || !first.organization || !second.organization) return false
  return first.date === second.date && normalize(first.organization) === normalize(second.organization)
}

export const findDuplicate = <Other extends Candidate>(receipt: Candidate, receipts: Other[]) =>
  receipts.find((other) => other.id !== receipt.id && isSameReceipt(receipt, other))
