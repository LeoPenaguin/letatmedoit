import type { Disk } from './disk.ts'
import { keptName } from './fileNames.ts'
import { type ReceiptRecords, type Shelf, type StoredReceipt, withoutFile } from './receiptRecords.ts'

// The file of each receipt: beside receipt.json, or in the person's folder once the receipt is kept.
export function createReceiptFiles(disk: Disk, { folderOf, ids, read, write, writeSafely }: ReceiptRecords) {
  const besideOf = (shelf: Shelf, stored: StoredReceipt) =>
    `${folderOf(shelf, stored.id)}/original.${stored.originalExtension ?? ''}`

  // Where the file really is: a cut in the middle of a move can leave it on either side.
  const locate = async (shelf: Shelf, stored: StoredReceipt) => {
    if (!stored.originalExtension) return undefined
    if (stored.file && (await disk.exists(stored.file))) return stored.file
    const beside = besideOf(shelf, stored)
    return (await disk.exists(beside)) ? beside : undefined
  }

  // Copied, then written down, then removed from the old place: a cut leaves one copy too many, never none.
  const moveFile = async (shelf: Shelf, stored: StoredReceipt, to: { path: string; file?: string }) => {
    const from = await locate(shelf, stored)
    const bytes = from && (await disk.read(from))
    if (!from || !bytes || from === to.path) return
    await writeSafely(to.path, bytes)
    await write(shelf, to.file ? { ...stored, file: to.file } : withoutFile(stored))
    await disk.remove(from)
  }

  // A name nobody uses yet: a file already in the person's folder is never replaced, and a missing one keeps its name.
  const freePath = async (year: string, stored: StoredReceipt) => {
    const { stem, extension } = keptName(stored)
    const taken = new Set<string>()
    for (const id of await ids('receipts')) {
      const file = (await read('receipts', id))?.file
      if (file) taken.add(file.toLowerCase())
    }
    for (let count = 1; ; count++) {
      const path = `${year}/${stem}${count > 1 ? ` (${String(count)})` : ''}.${extension}`
      if (!taken.has(path.toLowerCase()) && !(await disk.exists(path))) return path
    }
  }

  // Puts the file of a kept receipt in the folder of its year, and follows a corrected date.
  const place = async (id: string) => {
    const stored = await read('receipts', id)
    const year = stored?.fields.date?.slice(0, 4)
    if (!stored?.originalExtension || !year) return
    if (stored.file?.startsWith(`${year}/`) && (await disk.exists(stored.file))) return
    const path = await freePath(year, stored)
    await moveFile('receipts', stored, { path, file: path })
  }

  return { besideOf, locate, moveFile, place }
}
