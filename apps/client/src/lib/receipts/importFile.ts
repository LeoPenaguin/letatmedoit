import { fileFormat } from '@letatmedoit/core/files/fileFormat.ts'
import { type ReadFields, readSomething } from '@letatmedoit/core/parsing/parseReceipt.ts'
import { readReceipt } from '#lib/reader/readReceipt.ts'
import type { ReceiptStore, Reading, StoredReceipt } from '#lib/storage/receiptStore.ts'

export type Imported =
  | { status: 'notReceipt' } // neither a PDF nor a picture: no draft
  | { status: 'notSaved'; error: string } // the draft could not be written: the person is told
  | { status: 'saved'; drafts: StoredReceipt[] } // one per gift: a summary receipt gives several

const draftFields = ({ kind, ...fields }: ReadFields): StoredReceipt['fields'] => ({
  ...fields,
  ...(kind ? { kind: kind.kind, kindToConfirm: !kind.certain } : {}),
})

// One draft per gift, at least one even when nothing could be read: the person fills it by hand, the file is kept.
export async function importFile(file: File, store: ReceiptStore): Promise<Imported> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const format = fileFormat(bytes)
  if (!format) return { status: 'notReceipt' }
  let found: { fields: StoredReceipt['fields']; reading: Reading }[]
  try {
    found = (await readReceipt(bytes, format)).map((read) => ({
      fields: draftFields(read),
      reading: { outcome: readSomething(read) ? 'read' : 'nothingRead', kind: read.kind },
    }))
  } catch {
    found = [{ fields: {}, reading: { outcome: 'failed' } }]
  }
  // ponytail: each gift of a summary keeps its own copy of the file; one shared file if summaries get large.
  const drafts = found.map(({ fields, reading }) => ({
    id: crypto.randomUUID(),
    fields,
    originalExtension: format.extension,
    originalName: file.name,
    reading,
  }))
  try {
    for (const draft of drafts) await store.save('drafts', draft, bytes)
    return { status: 'saved', drafts }
  } catch (error) {
    return { status: 'notSaved', error: String(error) }
  }
}
