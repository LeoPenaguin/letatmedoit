import { today } from '@letatmedoit/core/format/format.ts'
import { summarizeYears } from '@letatmedoit/core/tax/years.ts'
import { receiptStore } from '#lib/storage/index.ts'
import { toReceipt } from './yearText.ts'

// Everything the screens show: the years, the drafts to check, and how many files could not be read.
export async function loadDonations() {
  const [kept, waiting] = await Promise.all([receiptStore.list('receipts'), receiptStore.list('drafts')])
  const receipts = kept.receipts.map(toReceipt).filter((receipt) => receipt !== undefined)
  return {
    // ponytail: no year is marked as declared until #47.
    years: summarizeYears(receipts, today(), new Set()),
    drafts: waiting.receipts,
    unreadable: kept.unreadable.length + waiting.unreadable.length + kept.receipts.length - receipts.length,
  }
}
