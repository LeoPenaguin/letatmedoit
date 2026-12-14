// Receipts kept on the device (IndexedDB), file included: in the no-account mode nothing leaves it.
import { createStore, del, entries, get, set } from 'idb-keyval'
import type { Donation } from '#lib/tax/types.ts'

// The receipt file as bytes: WebKit refuses File and Blob objects in IndexedDB in private browsing.
export type StoredFile = { name: string; type: string; bytes: ArrayBuffer }

export type Receipt = Donation & {
  id: string
  organization: string
  number?: string // the receipt number when it was read, to spot duplicates
  file?: StoredFile // the receipt itself, kept in case of a tax audit
  updatedAt?: string // ISO date of the last change: the most recent copy wins when devices sync
}

export const toStoredFile = async (file: File): Promise<StoredFile> => ({
  name: file.name,
  type: file.type,
  bytes: await file.arrayBuffer(),
})

const store = createStore('letatmedoit', 'local')
const RECEIPT_PREFIX = 'receipt:'
const DECLARED_YEARS = 'declaredYears'
const PENDING_DELETIONS = 'pendingDeletions'

export async function listReceipts(): Promise<Receipt[]> {
  const all = await entries<string, Receipt>(store)
  return all.filter(([key]) => key.startsWith(RECEIPT_PREFIX)).map(([, receipt]) => receipt)
}

export const getReceipt = (id: string) => get<Receipt>(`${RECEIPT_PREFIX}${id}`, store)

// Adds the receipt, or replaces the one with the same id.
export const saveReceipt = (receipt: Receipt) => set(`${RECEIPT_PREFIX}${receipt.id}`, receipt, store)

// Removes the copy on this device only: a deletion that came from another device.
export const forgetReceipt = (id: string) => del(`${RECEIPT_PREFIX}${id}`, store)

// Deletes the receipt, and remembers it until the other devices hear of it at the next sync.
export async function deleteReceipt(id: string) {
  await forgetReceipt(id)
  await set(PENDING_DELETIONS, [...(await listPendingDeletions()), id], store)
}

export async function listPendingDeletions(): Promise<string[]> {
  return (await get<string[]>(PENDING_DELETIONS, store)) ?? []
}

export async function clearPendingDeletion(id: string) {
  await set(
    PENDING_DELETIONS,
    (await listPendingDeletions()).filter((pending) => pending !== id),
    store,
  )
}

// Years the person said they declared: the site cannot know it otherwise.
export async function listDeclaredYears(): Promise<number[]> {
  return (await get<number[]>(DECLARED_YEARS, store)) ?? []
}

export async function markDeclared(taxYear: number) {
  const years = await listDeclaredYears()
  if (!years.includes(taxYear)) await set(DECLARED_YEARS, [...years, taxYear], store)
}
