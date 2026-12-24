import { expect, test } from 'vitest'
import { memoryDisk } from '#lib/storage/disk.ts'
import { createReceiptStore } from '#lib/storage/receiptStore.ts'
import { copyReceipts, exportReceipts, importReceipts, neutralize } from './transfer.ts'

// ignoreBOM keeps the BOM, to check it is there.
const decode = (bytes: Uint8Array | undefined) => new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)

async function filledStore() {
  const store = createReceiptStore(memoryDisk())
  await store.save(
    'receipts',
    {
      id: 'aaaaaaaa-1',
      fields: {
        organization: 'Croix-Rouge',
        amountCents: 5000,
        date: '2025-03-12',
        kind: 'personsInNeed',
        kindToConfirm: true,
        european: false,
        number: 'R-1',
      },
      originalExtension: 'pdf',
    },
    new TextEncoder().encode('%PDF-1.7 receipt'),
  )
  await store.save('receipts', {
    id: 'bbbbbbbb-2',
    fields: {
      organization: '=HYPERLINK("x")',
      amountCents: 1250,
      date: '2026-01-05',
      kind: 'generalInterest',
      kindToConfirm: false,
      european: true,
    },
  })
  // A draft is not a donation yet: it stays out of the export.
  await store.save('drafts', { id: 'cccccccc-3', fields: { organization: 'WWF' } })
  return store
}

test('exports the files by year, a table and dons.json', async () => {
  const target = memoryDisk()
  expect(await exportReceipts(await filledStore(), target)).toBe(2)
  expect(decode(await target.read('2025/2025-03-12 Croix-Rouge aaaaaaaa.pdf'))).toBe('%PDF-1.7 receipt')
  const csv = decode(await target.read('dons.csv'))
  expect(csv.split('\r\n')).toEqual([
    '\uFEFF"Année";"Date";"Organisme";"Montant en euros";"Type";"Type à confirmer";"Établi dans un autre pays européen";"Numéro du reçu";"Fichier"',
    '"2025";"2025-03-12";"Croix-Rouge";"50,00";"Aide aux personnes en difficulté";"oui";"non";"R-1";"2025/2025-03-12 Croix-Rouge aaaaaaaa.pdf"',
    `"2026";"2026-01-05";"'=HYPERLINK(""x"")";"12,50";"Intérêt général";"non";"oui";"";""`,
    '',
  ])
  expect(csv).not.toMatch(/%/u)
})

test('neutralizes every cell that starts like a formula', () => {
  expect(['=1+1', '+33', '-2', '@SUM', '\tx', 'Croix-Rouge'].map(neutralize)).toEqual([
    "'=1+1",
    "'+33",
    "'-2",
    "'@SUM",
    "'\tx",
    'Croix-Rouge',
  ])
})

test('gives back the same donations on an empty app, and no duplicate on a second import', async () => {
  const source = await filledStore()
  const target = memoryDisk()
  await exportReceipts(source, target)
  const empty = createReceiptStore(memoryDisk())
  expect(await importReceipts(target, empty)).toEqual({ added: 2, skipped: 0 })
  const [before, after] = await Promise.all([source.list('receipts'), empty.list('receipts')])
  expect(after.receipts).toEqual(before.receipts)
  expect(decode(await empty.original('receipts', after.receipts[0]))).toBe('%PDF-1.7 receipt')
  expect(await importReceipts(target, empty)).toEqual({ added: 0, skipped: 2 })
})

test('skips a probable duplicate kept under another id', async () => {
  const target = memoryDisk()
  await exportReceipts(await filledStore(), target)
  const other = createReceiptStore(memoryDisk())
  await other.save('drafts', {
    id: 'zz',
    fields: { organization: 'croix-rouge', amountCents: 5000, date: '2025-03-12' },
  })
  expect(await importReceipts(target, other)).toEqual({ added: 1, skipped: 1 })
})

test('keeps no file that is not a PDF or a picture', async () => {
  const source = memoryDisk()
  const entry = {
    id: 'w',
    organization: 'A',
    amountCents: 100,
    date: '2025-01-01',
    kind: 'generalInterest',
    kindToConfirm: false,
    european: false,
    file: '2025/a.pdf',
  }
  await source.write('dons.json', new TextEncoder().encode(JSON.stringify({ schemaVersion: 1, receipts: [entry] })))
  await source.write('2025/a.pdf', new TextEncoder().encode('not a pdf'))
  const store = createReceiptStore(memoryDisk())
  expect(await importReceipts(source, store)).toEqual({ added: 1, skipped: 0 })
  expect((await store.list('receipts')).receipts[0]?.originalExtension).toBeUndefined()
})

test('refuses a folder that is not an export', async () => {
  const store = createReceiptStore(memoryDisk())
  await expect(importReceipts(memoryDisk(), store)).rejects.toThrow('dons.json manque')
  const odd = memoryDisk()
  await odd.write('dons.json', new TextEncoder().encode('{"schemaVersion":2}'))
  await expect(importReceipts(odd, store)).rejects.toThrow('format connu')
  const escaping = {
    id: 'y',
    organization: 'A',
    amountCents: 100,
    date: '2025-01-01',
    kind: 'generalInterest',
    kindToConfirm: false,
    european: false,
    file: '../secret.pdf',
  }
  await odd.write(
    'dons.json',
    new TextEncoder().encode(JSON.stringify({ schemaVersion: 1, receipts: [{ id: 'x' }, escaping] })),
  )
  expect(await importReceipts(odd, store)).toEqual({ added: 0, skipped: 2 })
})

test('copies each kept file once into the visible folder, by year', async () => {
  const store = await filledStore()
  const folder = memoryDisk()
  expect(await copyReceipts(store, folder, ['bbbbbbbb-2'])).toBe(0) // typed by hand: no file
  expect(await copyReceipts(store, folder)).toBe(1)
  expect(decode(await folder.read('2025/2025-03-12 Croix-Rouge aaaaaaaa.pdf'))).toBe('%PDF-1.7 receipt')
  expect(await copyReceipts(store, folder)).toBe(0)
})
