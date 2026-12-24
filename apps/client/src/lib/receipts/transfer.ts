import { fileFormat } from '@letatmedoit/core/files/fileFormat.ts'
import { formatAmountInput } from '@letatmedoit/core/format/format.ts'
import { findDuplicate } from '@letatmedoit/core/receipts/duplicates.ts'
import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import type { DonationKind } from '@letatmedoit/core/tax/kinds.ts'
import type { Disk } from '#lib/storage/disk.ts'
import type { ReceiptStore } from '#lib/storage/receiptStore.ts'
import { toReceipt } from './yearText.ts'

// What the organization does, never its rate: a rate in a label would be wrong the day the rules change.
const KIND_LABELS: Record<DonationKind, string> = {
  generalInterest: 'Intérêt général',
  personsInNeed: 'Aide aux personnes en difficulté',
  domesticViolence: 'Aide aux victimes de violences domestiques',
  politicalParty: 'Parti politique',
  religiousHeritage: "Édifice religieux d'une petite commune",
  mayotte: 'Aide à Mayotte',
  chambord: 'Château de Chambord',
}

const SCHEMA_VERSION = 1
const encoder = new TextEncoder()

type Exported = Receipt & { file?: string } // file: the original, relative to the export folder

// A cell that starts like a formula is read as text by a spreadsheet, never run.
export const neutralize = (cell: string) => (/^[=+\-@\t\r]/u.test(cell) ? `'${cell}` : cell)
const csvCell = (cell: string) => `"${neutralize(cell).replaceAll('"', '""')}"`
const fileName = (text: string) => text.replaceAll(/[/\\:*?"<>|]/gu, '-').trim()

// « 2025/2025-03-12 Croix-Rouge aaaaaaaa.pdf »: sorted by year, readable, and never the same for two receipts.
export const copyName = (receipt: Receipt, extension: string) =>
  `${receipt.date.slice(0, 4)}/${receipt.date} ${fileName(receipt.organization)} ${receipt.id.slice(0, 8)}.${extension}`

function table(rows: Exported[]) {
  const header = [
    'Année',
    'Date',
    'Organisme',
    'Montant en euros',
    'Type',
    'Type à confirmer',
    'Établi dans un autre pays européen',
    'Numéro du reçu',
    'Fichier',
  ]
  const lines = rows.map((row) =>
    [
      row.date.slice(0, 4),
      row.date,
      row.organization,
      formatAmountInput(row.amountCents),
      KIND_LABELS[row.kind],
      row.kindToConfirm ? 'oui' : 'non',
      row.european ? 'oui' : 'non',
      row.number ?? '',
      row.file ?? '',
    ].map(csvCell),
  )
  // A BOM and semicolons: what a spreadsheet set to French opens without asking.
  return `\uFEFF${[header.map(csvCell), ...lines].map((line) => line.join(';')).join('\r\n')}\r\n`
}

// The files by year, a table to read, and dons.json for the app to take them back.
export async function exportReceipts(store: ReceiptStore, target: Disk) {
  const rows: Exported[] = []
  for (const stored of (await store.list('receipts')).receipts) {
    const receipt = toReceipt(stored)
    if (!receipt) continue
    const original = await store.original('receipts', stored)
    const row: Exported = { ...receipt }
    if (original && stored.originalExtension) {
      row.file = copyName(receipt, stored.originalExtension)
      await target.write(row.file, original)
    }
    rows.push(row)
  }
  rows.sort((first, second) => first.date.localeCompare(second.date))
  await target.write('dons.csv', encoder.encode(table(rows)))
  await target.write(
    'dons.json',
    encoder.encode(JSON.stringify({ schemaVersion: SCHEMA_VERSION, receipts: rows }, null, 2)),
  )
  return rows.length
}

const isExported = (value: unknown): value is Exported => {
  if (typeof value !== 'object' || value === null) return false
  const { id, organization, amountCents, date, kind, kindToConfirm, european, number, file } = value as Record<
    string,
    unknown
  >
  return (
    typeof kindToConfirm === 'boolean' &&
    typeof european === 'boolean' &&
    (number === undefined || typeof number === 'string') &&
    // Inside the export folder only: an edited dons.json never reaches a file elsewhere.
    (file === undefined || (typeof file === 'string' && !file.split('/').includes('..'))) &&
    typeof id === 'string' &&
    typeof organization === 'string' &&
    typeof amountCents === 'number' &&
    typeof date === 'string' &&
    typeof kind === 'string' &&
    kind in KIND_LABELS
  )
}

// Takes an export back. A receipt already there, by its id or as a probable duplicate, is left out.
export async function importReceipts(source: Disk, store: ReceiptStore) {
  const bytes = await source.read('dons.json')
  if (!bytes) throw new Error("ce dossier n'est pas un export de L'État me doit : dons.json manque")
  const content = JSON.parse(new TextDecoder().decode(bytes)) as { schemaVersion?: unknown; receipts?: unknown }
  if (content.schemaVersion !== SCHEMA_VERSION || !Array.isArray(content.receipts)) {
    throw new Error("dons.json n'est pas dans un format connu")
  }
  const shelves = await Promise.all([store.list('receipts'), store.list('drafts')])
  const known = shelves.flatMap(({ receipts }) => receipts.map(({ id, fields }) => ({ id, ...fields })))
  let added = 0
  let skipped = 0
  for (const entry of content.receipts as unknown[]) {
    if (!isExported(entry) || known.some(({ id }) => id === entry.id) || findDuplicate(entry, known)) {
      skipped++
      continue
    }
    const { id, file, ...fields } = entry
    const original = file ? await source.read(file) : undefined
    // The extension comes from the content, never from a name that could point anywhere.
    const extension = original && fileFormat(original)?.extension
    await store.save(
      'receipts',
      {
        id,
        fields,
        ...(extension ? { originalExtension: extension } : {}),
      },
      original,
    )
    known.push({ id, ...fields })
    added++
  }
  return { added, skipped }
}

// The visible copy: each kept receipt's file in the picked folder. A copy already there is never written again.
export async function copyReceipts(store: ReceiptStore, target: Disk, ids?: string[]) {
  let copied = 0
  for (const stored of (await store.list('receipts')).receipts) {
    const receipt = toReceipt(stored)
    if (!receipt || !stored.originalExtension || (ids && !ids.includes(stored.id))) continue
    const path = copyName(receipt, stored.originalExtension)
    const original = await store.original('receipts', stored)
    // ponytail: reads the copy to see if it is there; a Disk.exists if folders grow large.
    if (!original || (await target.read(path))) continue
    await target.write(path, original)
    copied++
  }
  return copied
}
