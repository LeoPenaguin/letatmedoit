import { formatDate, formatEuros } from '@letatmedoit/core/format/format.ts'
import type { StoredReceipt } from '#lib/storage/receiptStore.ts'

// « Croix-Rouge, 50 €, 12 mars 2026 », with whatever was read.
export const describe = ({ fields }: StoredReceipt) =>
  [
    fields.organization,
    fields.amountCents === undefined ? undefined : formatEuros(fields.amountCents),
    fields.date && formatDate(fields.date),
  ]
    .filter(Boolean)
    .join(', ')
