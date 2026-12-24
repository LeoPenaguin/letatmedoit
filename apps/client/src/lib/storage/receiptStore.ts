import type { KindGuess } from '@letatmedoit/core/parsing/findKind.ts'
import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import type { Disk } from './disk.ts'

// <data folder>/<shelf>/<id>/receipt.json and original.<extension>: plain files, readable and saved without the app.
export type Shelf = 'receipts' | 'drafts' | 'trash'

// A draft holds what was read, maybe nothing; a checked receipt holds every field.
export type StoredReceipt = {
  id: string
  fields: Partial<Omit<Receipt, 'id'>>
  originalExtension?: string // « pdf », « jpg »…, none for a receipt typed by hand
  reading?: Reading // how the app read the file, kept for the check screen
}

// failed: an engine broke, which the person is told; nothingRead: the file says nothing the app understands.
export type Reading = { outcome: 'read' | 'nothingRead' | 'failed'; kind?: KindGuess }

// Bump it with every change of the format, and keep reading the older ones.
const SCHEMA_VERSION = 1

export type Listing = { receipts: StoredReceipt[]; unreadable: string[] } // unreadable: the paths, left in place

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

export function createReceiptStore(disk: Disk) {
  // Written aside, then renamed: a power cut leaves the old file or the new one, never half of one.
  const writeSafely = async (path: string, bytes: Uint8Array) => {
    await disk.write(`${path}.tmp`, bytes)
    await disk.rename(`${path}.tmp`, path)
  }

  const read = async (shelf: Shelf, id: string) => {
    const bytes = await disk.read(`${shelf}/${id}/receipt.json`)
    const value = bytes && parse(bytes)
    if (!isStoredReceipt(value, id)) return undefined
    const stored: StoredReceipt = { id: value.id, fields: value.fields }
    if (value.originalExtension) stored.originalExtension = value.originalExtension
    if (value.reading) stored.reading = value.reading
    return stored
  }

  return {
    async list(shelf: Shelf): Promise<Listing> {
      const listing: Listing = { receipts: [], unreadable: [] }
      for (const id of await disk.folders(shelf)) {
        const stored = await read(shelf, id)
        if (stored) listing.receipts.push(stored)
        else listing.unreadable.push(`${shelf}/${id}/receipt.json`)
      }
      return listing
    },

    // The original goes first, and is never written again: receipt.json never points to a missing file.
    async save(shelf: Shelf, stored: StoredReceipt, original?: Uint8Array) {
      const folder = `${shelf}/${stored.id}`
      if (original && stored.originalExtension) {
        const path = `${folder}/original.${stored.originalExtension}`
        if (!(await disk.read(path))) await writeSafely(path, original)
      }
      const json = JSON.stringify({ schemaVersion: SCHEMA_VERSION, ...stored }, null, 2)
      await writeSafely(`${folder}/receipt.json`, encoder.encode(json))
    },

    async original(shelf: Shelf, stored: StoredReceipt) {
      return stored.originalExtension
        ? disk.read(`${shelf}/${stored.id}/original.${stored.originalExtension}`)
        : undefined
    },

    // Checking a draft, throwing it away or getting it back: the whole folder moves, nothing is deleted.
    async move(id: string, from: Shelf, to: Shelf) {
      await disk.rename(`${from}/${id}`, `${to}/${id}`)
    },
  }
}

export type ReceiptStore = ReturnType<typeof createReceiptStore>
