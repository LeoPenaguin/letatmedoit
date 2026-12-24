import { describe, expect, test } from 'vitest'
import { type Disk, memoryDisk } from './disk.ts'
import { createReceiptStore, type StoredReceipt } from './receiptStore.ts'

const bytes = (text: string) => new TextEncoder().encode(text)
const text = (value: Uint8Array | undefined) => new TextDecoder().decode(value)

const RECEIPT: StoredReceipt = {
  id: 'b1d0',
  fields: { organization: 'Chorale du Vieux Port', amountCents: 4000, date: '2026-03-12' },
  originalExtension: 'pdf',
}

test('keeps a receipt and its original as plain files', async () => {
  const disk = memoryDisk()
  const store = createReceiptStore(disk)
  await store.save('receipts', RECEIPT, bytes('%PDF-1.7'))
  expect(JSON.parse(text(await disk.read('receipts/b1d0/receipt.json')))).toEqual({ schemaVersion: 1, ...RECEIPT })
  expect(text(await store.original('receipts', RECEIPT))).toBe('%PDF-1.7')
  expect(await store.list('receipts')).toEqual({ receipts: [RECEIPT], unreadable: [] })
})

test('never writes the original again', async () => {
  const store = createReceiptStore(memoryDisk())
  await store.save('drafts', RECEIPT, bytes('first'))
  await store.save('drafts', { ...RECEIPT, fields: { amountCents: 5000 } }, bytes('second'))
  expect(text(await store.original('drafts', RECEIPT))).toBe('first')
})

test('has no original for a receipt typed by hand', async () => {
  const store = createReceiptStore(memoryDisk())
  const typed = { id: 'c2', fields: { amountCents: 1000 } }
  await store.save('receipts', typed)
  expect(await store.original('receipts', typed)).toBeUndefined()
})

describe('writing safely', () => {
  // A disk that dies right after writing the temporary file, like a power cut.
  const cutBeforeRename = (disk: Disk): Disk => ({
    ...disk,
    rename: async () => Promise.reject(new Error('power cut')),
  })

  test('keeps the previous version when a write is cut', async () => {
    const disk = memoryDisk()
    await createReceiptStore(disk).save('receipts', RECEIPT)
    const broken = createReceiptStore(cutBeforeRename(disk))
    await expect(broken.save('receipts', { ...RECEIPT, fields: {} })).rejects.toThrow('power cut')
    expect((await createReceiptStore(disk).list('receipts')).receipts).toEqual([RECEIPT])
  })
})

describe('the trash', () => {
  test('moves a receipt with its original, and back', async () => {
    const store = createReceiptStore(memoryDisk())
    await store.save('receipts', RECEIPT, bytes('%PDF'))
    await store.move(RECEIPT.id, 'receipts', 'trash')
    expect((await store.list('receipts')).receipts).toEqual([])
    expect((await store.list('trash')).receipts).toEqual([RECEIPT])
    await store.move(RECEIPT.id, 'trash', 'receipts')
    expect(text(await store.original('receipts', RECEIPT))).toBe('%PDF')
  })
})

describe('a damaged file', () => {
  test.each([
    ['broken JSON', '{"schemaVersion": 1,'],
    ['an unknown format', JSON.stringify({ schemaVersion: 99, id: 'bad', fields: {} })],
    ['another id', JSON.stringify({ schemaVersion: 1, id: 'other', fields: {} })],
    ['no fields', JSON.stringify({ schemaVersion: 1, id: 'bad' })],
    ['not an object', 'null'],
  ])('reports %s and leaves it in place', async (_case, content) => {
    const disk = memoryDisk()
    const store = createReceiptStore(disk)
    await store.save('receipts', RECEIPT)
    await disk.write('receipts/bad/receipt.json', bytes(content))
    expect(await store.list('receipts')).toEqual({ receipts: [RECEIPT], unreadable: ['receipts/bad/receipt.json'] })
    expect(text(await disk.read('receipts/bad/receipt.json'))).toBe(content)
  })

  test('reports a folder without its receipt.json', async () => {
    const disk = memoryDisk()
    await disk.write('drafts/lost/original.jpg', bytes('jpg'))
    expect((await createReceiptStore(disk).list('drafts')).unreadable).toEqual(['drafts/lost/receipt.json'])
  })
})

test('lists nothing on a new Mac', async () => {
  expect(await createReceiptStore(memoryDisk()).list('receipts')).toEqual({ receipts: [], unreadable: [] })
})
