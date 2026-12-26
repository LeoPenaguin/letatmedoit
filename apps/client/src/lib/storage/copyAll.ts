import type { DeclarationStore } from './declarationStore.ts'
import { type Shelf, type StoredReceipt, withoutFile } from './receiptRecords.ts'
import type { ReceiptStore } from './receiptStore.ts'

export type Stores = { receipts: ReceiptStore; declarations: DeclarationStore }
export type Moved = { shelf: Shelf; stored: StoredReceipt }[]

const SHELVES: Shelf[] = ['receipts', 'drafts', 'trash']

const isSame = (first?: Uint8Array, second?: Uint8Array) =>
  first?.length === second?.length && (first ?? []).every((byte, index) => byte === second?.[index])

// What one place holds for a receipt, wherever its file is.
const content = (stored: StoredReceipt) => JSON.stringify(withoutFile(stored))

// Copies everything from one place to another, and reads each copy again. Nothing is removed here. left: what could
// not be read, or is different on the other side, and must stay where it is.
export async function copyAll(source: Stores, target: Stores): Promise<{ moved: Moved; left: number }> {
  const moved: Moved = []
  let left = 0
  const there = new Set<string>()
  for (const shelf of SHELVES) for (const { id } of (await target.receipts.list(shelf)).receipts) there.add(id)
  for (const shelf of SHELVES) {
    const { receipts, unreadable } = await source.receipts.list(shelf)
    left += unreadable.length
    for (const stored of receipts) {
      const original = await source.receipts.original(shelf, stored)
      if (!there.has(stored.id)) await target.receipts.save(shelf, withoutFile(stored), original)
    }
    const copies = new Map((await target.receipts.list(shelf)).receipts.map((copy) => [copy.id, copy]))
    for (const stored of receipts) {
      const copy = copies.get(stored.id)
      const same =
        copy !== undefined &&
        content(copy) === content(stored) &&
        isSame(await source.receipts.original(shelf, stored), await target.receipts.original(shelf, copy))
      if (same) moved.push({ shelf, stored })
      else left++
    }
  }
  return { moved, left: left + (await copyDeclarations(source, target)) }
}

async function copyDeclarations(source: Stores, target: Stores) {
  const there = await target.declarations.all()
  let different = 0
  for (const [taxYear, declaration] of await source.declarations.all()) {
    const other = there.get(taxYear)
    if (!other) await target.declarations.save(declaration)
    else if (JSON.stringify(other) !== JSON.stringify(declaration)) different++
  }
  return different
}

// Everything is already in the new place: what cannot be removed from the old one is counted, and stops nothing.
export async function removeMoved(source: Stores, { moved, left }: { moved: Moved; left: number }) {
  let kept = left
  for (const { shelf, stored } of moved) {
    await source.receipts.remove(shelf, stored).catch(() => kept++)
  }
  if (kept === 0) await source.declarations.clear().catch(() => kept++)
  return kept
}
