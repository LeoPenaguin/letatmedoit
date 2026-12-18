// Turns files dropped together into drafts, one per file, read one after the other on the device.
import { readReceipt } from '#lib/reader/readReceipt.ts'
import { saveDraft, toStoredFile } from './store.ts'

const isReceiptFile = (file: File) => file.type === 'application/pdf' || file.type.startsWith('image/')

// skipped: files that are neither a PDF nor a picture. Rejects when a draft could not be kept on the device.
export async function importFiles(files: File[], onprogress: (done: number) => void) {
  const readable = files.filter(isReceiptFile)
  for (const [index, file] of readable.entries()) {
    onprogress(index)
    // A file that cannot be read still makes a draft: the person fills it by hand, the file is kept.
    const fields = (await readReceipt(file).catch(() => undefined)) ?? {}
    await saveDraft({
      id: crypto.randomUUID(),
      fields,
      file: await toStoredFile(file),
      createdAt: new Date().toISOString(),
    })
  }
  return { created: readable.length, skipped: files.length - readable.length }
}
