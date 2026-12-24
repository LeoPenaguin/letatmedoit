import { parseReceipts } from '@letatmedoit/core/parsing/parseReceipt.ts'
import { expect, test, vi } from 'vitest'
import { memoryDisk } from '#lib/storage/disk.ts'
import { createReceiptStore } from '#lib/storage/receiptStore.ts'
import { importFile } from './importFile.ts'

// The engines run only in the app: here, a PDF reads as a receipt, a picture as nothing, « BROKEN » as a failure.
vi.mock('#lib/reader/readReceipt.ts', () => ({
  readReceipt: vi.fn(async (bytes: Uint8Array, format: { kind: string }) => {
    const text = new TextDecoder().decode(bytes)
    if (text.includes('BROKEN')) throw new Error('engine down')
    // A summary receipt: the text after the PDF header, read by the real parser.
    if (text.includes('Don du')) return Promise.resolve(parseReceipts(text.slice(9)))
    return Promise.resolve([
      format.kind === 'pdf'
        ? {
            organization: 'Croix-Rouge',
            amountCents: 5000,
            date: '2026-03-12',
            european: false,
            kind: { kind: 'personsInNeed', certain: false, clue: 'case cochée' },
          }
        : { european: false },
    ])
  }),
}))

const PDF = new File(['%PDF-1.7 receipt'], 'recu.pdf')
const PHOTO = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'photo.jpg')

test('makes ten drafts from ten files, with their originals', async () => {
  const store = createReceiptStore(memoryDisk())
  for (let index = 0; index < 10; index++) await importFile(PDF, store)
  const { receipts } = await store.list('drafts')
  expect(receipts).toHaveLength(10)
  expect(new TextDecoder().decode(await store.original('drafts', receipts[0]))).toBe('%PDF-1.7 receipt')
})

test('keeps what was read and how sure the kind is', async () => {
  const imported = await importFile(PDF, createReceiptStore(memoryDisk()))
  expect(imported.status === 'saved' && imported.drafts[0]).toMatchObject({
    fields: { organization: 'Croix-Rouge', amountCents: 5000, kind: 'personsInNeed', kindToConfirm: true },
    originalExtension: 'pdf',
    reading: { outcome: 'read', kind: { clue: 'case cochée' } },
  })
})

test('makes a draft of a picture with nothing read', async () => {
  const imported = await importFile(PHOTO, createReceiptStore(memoryDisk()))
  expect(imported.status === 'saved' && imported.drafts[0]?.reading).toEqual({
    outcome: 'nothingRead',
    kind: undefined,
  })
})

test('makes a draft when the reading breaks, and says so', async () => {
  const imported = await importFile(new File(['%PDF-1.7 BROKEN'], 'cassé.pdf'), createReceiptStore(memoryDisk()))
  expect(imported.status === 'saved' && imported.drafts[0]).toMatchObject({
    fields: {},
    reading: { outcome: 'failed' },
  })
})

test('recognizes a renamed file by its content', async () => {
  const imported = await importFile(new File(['%PDF-1.7'], 'scan.jpg'), createReceiptStore(memoryDisk()))
  expect(imported.status === 'saved' && imported.drafts[0]?.originalExtension).toBe('pdf')
})

test('adds no draft for a file that is not a receipt', async () => {
  const store = createReceiptStore(memoryDisk())
  expect(await importFile(new File(['hello'], 'notes.txt'), store)).toEqual({ status: 'notReceipt' })
  expect((await store.list('drafts')).receipts).toEqual([])
})

test('says when the draft could not be written', async () => {
  const store = createReceiptStore({ ...memoryDisk(), write: async () => Promise.reject(new Error('disk full')) })
  expect(await importFile(PDF, store)).toEqual({ status: 'notSaved', error: 'Error: disk full' })
})

test('makes one draft per gift of a summary receipt, each with the file', async () => {
  const summary = new File(
    ['%PDF-1.7\nOrganisme : Les Amis du Square\nDon du 02/12/2025  10,00 €\nDon du 02/01/2026  10,00 €'],
    'recap.pdf',
  )
  const store = createReceiptStore(memoryDisk())
  const imported = await importFile(summary, store)
  expect(imported.status === 'saved' && imported.drafts.map(({ fields }) => fields.date)).toEqual([
    '2025-12-02',
    '2026-01-02',
  ])
  const { receipts } = await store.list('drafts')
  expect(await Promise.all(receipts.map(async (draft) => (await store.original('drafts', draft))?.length))).toEqual([
    summary.size,
    summary.size,
  ])
})
