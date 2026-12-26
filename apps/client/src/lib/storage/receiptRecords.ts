import type { KindGuess } from '@letatmedoit/core/parsing/findKind.ts'
import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import type { Disk } from './disk.ts'

// <folder>/<year>/<the person's own file name>: the file of a kept receipt, theirs to open without the app.
// <folder>/<prefix><shelf>/<id>/receipt.json: what the app keeps of it. The file of a draft or of a thrown receipt
// waits beside it, as original.<extension>.
export type Shelf = 'receipts' | 'drafts' | 'trash'

// A draft holds what was read, maybe nothing; a checked receipt holds every field.
export type StoredReceipt = {
  id: string
  fields: Partial<Omit<Receipt, 'id'>>
  originalExtension?: string // « pdf », « jpg »…, none for a receipt typed by hand
  originalName?: string // as the person named the file
  file?: string // where the file of a kept receipt is, « 2025/scan.pdf »
  reading?: Reading // how the app read the file, kept for the check screen
}

// failed: an engine broke, which the person is told; nothingRead: the file says nothing the app understands.
export type Reading = { outcome: 'read' | 'nothingRead' | 'failed'; kind?: KindGuess }

// Bump it with every change of the format, and keep reading the older ones.
const SCHEMA_VERSION = 1

const encoder = new TextEncoder()
const decoder = new TextDecoder()

const isStoredReceipt = (value: unknown, id: string): value is { schemaVersion: number } & StoredReceipt => {
  if (typeof value !== 'object' || value === null) return false
  const { schemaVersion, id: storedId, fields } = value as Record<string, unknown>
  return schemaVersion === SCHEMA_VERSION && storedId === id && typeof fields === 'object' && fields !== null
}

const parse = (bytes: Uint8Array): unknown => {
  try {
    return JSON.parse(decoder.decode(bytes))
  } catch {
    return undefined
  }
}

// Never outside the folder, even when receipt.json was changed by hand or by another device.
const isInsideYear = (path: unknown): path is string => typeof path === 'string' && /^\d{4}\/[^/\\]+$/u.test(path)

export const withoutFile = (stored: StoredReceipt) => {
  const copy = { ...stored }
  delete copy.file
  return copy
}

// receipt.json of each receipt. prefix: where the app's own files are, apart from the person's.
export function createReceiptRecords(disk: Disk, prefix: string) {
  const folderOf = (shelf: Shelf, id: string) => `${prefix}${shelf}/${id}`
  const ids = async (shelf: Shelf) => disk.folders(`${prefix}${shelf}`)

  // Written aside, then renamed: a power cut leaves the old file or the new one, never half of one.
  const writeSafely = async (path: string, bytes: Uint8Array) => {
    await disk.write(`${path}.tmp`, bytes)
    await disk.rename(`${path}.tmp`, path)
  }

  const read = async (shelf: Shelf, id: string) => {
    const bytes = await disk.read(`${folderOf(shelf, id)}/receipt.json`)
    const value = bytes && parse(bytes)
    if (!isStoredReceipt(value, id)) return undefined
    const stored: StoredReceipt = { id: value.id, fields: value.fields }
    if (value.originalExtension) stored.originalExtension = value.originalExtension
    if (value.reading) stored.reading = value.reading
    if (value.originalName) stored.originalName = value.originalName
    if (isInsideYear(value.file)) stored.file = value.file
    return stored
  }

  const write = async (shelf: Shelf, stored: StoredReceipt) => {
    const json = JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...stored }, null, 2)
    await writeSafely(`${folderOf(shelf, stored.id)}/receipt.json`, encoder.encode(json))
  }

  return { folderOf, ids, read, write, writeSafely }
}

export type ReceiptRecords = ReturnType<typeof createReceiptRecords>
