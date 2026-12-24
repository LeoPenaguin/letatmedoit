import { today } from '@letatmedoit/core/format/format.ts'
import { summarizeYears } from '@letatmedoit/core/tax/years.ts'
import { declarationStore, receiptStore } from '#lib/storage/index.ts'
import { toReceipt } from './yearText.ts'

// Everything the screens show: the years, the drafts to check, and how many files could not be read.
export async function loadDonations() {
  const [kept, waiting, declarations] = await Promise.all([
    receiptStore.list('receipts'),
    receiptStore.list('drafts'),
    declarationStore.all(),
  ])
  const receipts = kept.receipts.map(toReceipt).filter((receipt) => receipt !== undefined)
  return {
    years: summarizeYears(receipts, today(), new Set(declarations.keys())),
    declarations,
    drafts: waiting.receipts,
    unreadable: kept.unreadable.length + waiting.unreadable.length + kept.receipts.length - receipts.length,
  }
}
