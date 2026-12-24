import { fileFormat } from '@letatmedoit/core/files/fileFormat.ts'
import { type ReadFields, readSomething } from '@letatmedoit/core/parsing/parseReceipt.ts'
import { readReceipt } from '#lib/reader/readReceipt.ts'
import type { ReceiptStore, Reading, StoredReceipt } from '#lib/storage/receiptStore.ts'

export type Imported =
  | { status: 'notReceipt' } // neither a PDF nor a picture: no draft
  | { status: 'notSaved'; error: string } // the draft could not be written: the person is told
  | { status: 'saved'; draft: StoredReceipt }

const draftFields = ({ kind, ...fields }: ReadFields): StoredReceipt['fields'] => ({
  ...fields,
  ...(kind ? { kind: kind.kind, kindToConfirm: !kind.certain } : {}),
})

// One file, one draft, even when nothing could be read: the person fills it by hand, the file is kept.
export async function importFile(file: File, store: ReceiptStore): Promise<Imported> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const format = fileFormat(bytes)
  if (!format) return { status: 'notReceipt' }
  let fields: StoredReceipt['fields'] = {}
  let reading: Reading
  try {
    const read = await readReceipt(bytes, format)
    fields = draftFields(read)
    reading = { outcome: readSomething(read) ? 'read' : 'nothingRead', kind: read.kind }
  } catch {
    reading = { outcome: 'failed' }
  }
  const draft: StoredReceipt = { id: crypto.randomUUID(), fields, originalExtension: format.extension, reading }
  try {
    await store.save('drafts', draft, bytes)
    return { status: 'saved', draft }
  } catch (error) {
    return { status: 'notSaved', error: String(error) }
  }
}
