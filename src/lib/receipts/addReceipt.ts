// Adds a new receipt, after asking the person when it looks like one already kept.
import { formatDate, formatEuros } from '#lib/format.ts'
import { findDuplicate } from './duplicates.ts'
import { listReceipts, saveReceipt, type Receipt } from './store.ts'

const duplicateQuestion = (duplicate: Receipt) =>
  `Tu as déjà enregistré ce reçu : ${duplicate.organization}, ${formatEuros(duplicate.amountCents)}, ${formatDate(duplicate.date)}. L'ajouter quand même ?`

// False when the person chose not to add it twice.
export async function addReceipt(receipt: Receipt) {
  const duplicate = findDuplicate(receipt, await listReceipts())
  if (duplicate && !confirm(duplicateQuestion(duplicate))) return false
  await saveReceipt(receipt)
  return true
}
