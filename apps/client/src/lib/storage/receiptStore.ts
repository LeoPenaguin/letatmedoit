import type { Disk } from './disk.ts'
import { createReceiptFiles } from './receiptFiles.ts'
import { createReceiptRecords, type Shelf, type StoredReceipt, withoutFile } from './receiptRecords.ts'

export type { Reading, Shelf, StoredReceipt } from './receiptRecords.ts'

export type Listing = { receipts: StoredReceipt[]; unreadable: string[] } // unreadable: the paths, left in place

export function createReceiptStore(disk: Disk, prefix = '') {
  const records = createReceiptRecords(disk, prefix)
  const { folderOf, ids, read, write, writeSafely } = records
  const { besideOf, locate, moveFile, place } = createReceiptFiles(disk, records)

  return {
    async list(shelf: Shelf): Promise<Listing> {
      const listing: Listing = { receipts: [], unreadable: [] }
      for (const id of await ids(shelf)) {
        const stored = await read(shelf, id)
        if (stored) listing.receipts.push(stored)
        else listing.unreadable.push(`${folderOf(shelf, id)}/receipt.json`)
      }
      return listing
    },

    // The original goes first, and is never written again: receipt.json never points to a missing file.
    async save(shelf: Shelf, stored: StoredReceipt, original?: Uint8Array) {
      if (original && stored.originalExtension && !(await locate(shelf, stored))) {
        await writeSafely(besideOf(shelf, stored), original)
      }
      await write(shelf, stored)
      if (shelf === 'receipts') await place(stored.id)
    },

    locate,

    async original(shelf: Shelf, stored: StoredReceipt) {
      const path = await locate(shelf, stored)
      return path ? disk.read(path) : undefined
    },

    // Checking a draft, throwing a receipt away or getting it back: its file follows, nothing is deleted.
    async move(id: string, from: Shelf, to: Shelf) {
      const stored = await read(from, id)
      if (stored?.file) {
        await moveFile(from, stored, { path: besideOf(from, stored) })
        await write(from, withoutFile(stored)) // even when the file is missing: its place is free again
      }
      await disk.rename(folderOf(from, id), folderOf(to, id))
      if (to === 'receipts') await place(id)
    },

    // For good, file included. Only for a receipt that was copied elsewhere and read again there.
    async remove(shelf: Shelf, stored: StoredReceipt) {
      if (stored.file) await disk.remove(stored.file)
      await disk.remove(folderOf(shelf, stored.id))
    },
  }
}

export type ReceiptStore = ReturnType<typeof createReceiptStore>
