import type { Receipt } from './receipt.ts'

const normalize = (text: string) => text.trim().toLocaleLowerCase('fr-FR')

// The same receipt twice: same number and amount when both numbers were read, otherwise same organization, amount
// and date. Two real donations can match the second rule (a monthly gift of the same amount on the same day is
// unlikely): the person is asked, never blocked.
function isSameReceipt(first: Receipt, second: Receipt) {
  if (first.amountCents !== second.amountCents) return false
  if (first.number && second.number) return first.number === second.number
  return first.date === second.date && normalize(first.organization) === normalize(second.organization)
}

export const findDuplicate = (receipt: Receipt, receipts: Receipt[]) =>
  receipts.find((other) => other.id !== receipt.id && isSameReceipt(receipt, other))
