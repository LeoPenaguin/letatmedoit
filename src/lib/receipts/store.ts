// Receipts kept on the device (IndexedDB), file included: in the no-account mode nothing leaves it.
import { createStore, del, entries, get, set } from 'idb-keyval'
import type { ReadFields } from '#lib/reader/parseReceipt.ts'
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
const DRAFT_PREFIX = 'draft:'
const DECLARED_YEARS = 'declaredYears'
const PENDING_DELETIONS = 'pendingDeletions'
const PENDING_YEARS = 'pendingYears'

export async function listReceipts(): Promise<Receipt[]> {
  const all = await entries<string, Receipt>(store)
  return all.filter(([key]) => key.startsWith(RECEIPT_PREFIX)).map(([, receipt]) => receipt)
}

export const getReceipt = (id: string) => get<Receipt>(`${RECEIPT_PREFIX}${id}`, store)

// Adds the receipt, or replaces the one with the same id.
export const saveReceipt = (receipt: Receipt) => set(`${RECEIPT_PREFIX}${receipt.id}`, receipt, store)

// Removes the copy on this device only: a deletion that came from another device.
export const forgetReceipt = (id: string) => del(`${RECEIPT_PREFIX}${id}`, store)

// Deletes the receipt, and remembers it until the other devices hear of it at the next sync. A year left without
// receipts is no longer declared: a receipt added there later starts from scratch.
export async function deleteReceipt(id: string) {
  const receipt = await getReceipt(id)
  await forgetReceipt(id)
  await set(PENDING_DELETIONS, [...(await listPendingDeletions()), id], store)
  const taxYear = receipt && Number(receipt.date.slice(0, 4))
  if (!taxYear) return
  const left = await listReceipts()
  if (!left.some(({ date }) => date.startsWith(`${String(taxYear)}-`))) await unmarkDeclared(taxYear)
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

// Changes of the declared years made here since the last sync: they win over what the server says.
export type PendingYears = { declared: number[]; undeclared: number[] }

export async function listPendingYears(): Promise<PendingYears> {
  return (await get<PendingYears>(PENDING_YEARS, store)) ?? { declared: [], undeclared: [] }
}

export const clearPendingYears = () => del(PENDING_YEARS, store)

export const setDeclaredYears = (years: number[]) => set(DECLARED_YEARS, years, store)

async function changeYear(taxYear: number, declared: boolean) {
  const years = (await listDeclaredYears()).filter((year) => year !== taxYear)
  await setDeclaredYears(declared ? [...years, taxYear] : years)
  const pending = await listPendingYears()
  const without = (list: number[]) => list.filter((year) => year !== taxYear)
  await set(
    PENDING_YEARS,
    declared
      ? { declared: [...without(pending.declared), taxYear], undeclared: without(pending.undeclared) }
      : { declared: without(pending.declared), undeclared: [...without(pending.undeclared), taxYear] },
    store,
  )
}

export const markDeclared = (taxYear: number) => changeYear(taxYear, true)

// « Finalement, pas encore déclaré »: a click by mistake, or a year declared too early.
export const unmarkDeclared = (taxYear: number) => changeYear(taxYear, false)

// A file dropped with others on the home screen, and what was read on it: it becomes a receipt once the person has
// checked it. ponytail: drafts stay on this device and are not synced; sync them if people start them on a phone
// and finish them on a computer.
export type Draft = { id: string; fields: ReadFields; file: StoredFile; createdAt: string }

export async function listDrafts(): Promise<Draft[]> {
  const all = await entries<string, Draft>(store)
  return all
    .filter(([key]) => key.startsWith(DRAFT_PREFIX))
    .map(([, draft]) => draft)
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
}

export const getDraft = (id: string) => get<Draft>(`${DRAFT_PREFIX}${id}`, store)

export const saveDraft = (draft: Draft) => set(`${DRAFT_PREFIX}${draft.id}`, draft, store)

export const deleteDraft = (id: string) => del(`${DRAFT_PREFIX}${id}`, store)
