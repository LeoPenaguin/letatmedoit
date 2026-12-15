// Every receipt in one .zip, made on the device: the files by year, and a table that also lists those typed by hand.
import { strToU8, zipSync } from 'fflate'
import { formatAmountInput } from '#lib/format.ts'
import type { Receipt, StoredFile } from '#lib/receipts/store.ts'

const KIND_LABELS = { generalInterest: 'Intérêt général (66 %)', personsInNeed: 'Personnes en difficulté (75 %)' }

// Characters that file systems refuse in a name.
const safeName = (text: string) => text.replace(/[\\/:*?"<>|]/gu, '-').trim()

function fileName(receipt: Receipt, file: StoredFile, taken: Set<string>) {
  const extension = file.name.slice(file.name.lastIndexOf('.') + 1)
  const base = `${receipt.date.slice(0, 4)}/${receipt.date} ${safeName(receipt.organization)}`
  let name = `${base}.${extension}`
  for (let copy = 2; taken.has(name); copy++) name = `${base} (${String(copy)}).${extension}`
  taken.add(name)
  return name
}

// Semicolons, as French spreadsheets expect; quotes around every field.
const csvField = (value: string) => `"${value.replaceAll('"', '""')}"`

function table(receipts: Receipt[]) {
  const header = ['Date', 'Organisme', 'Montant (€)', 'Type de don', 'Numéro du reçu', 'Fichier']
  const rows = receipts.map((receipt) => [
    receipt.date,
    receipt.organization,
    formatAmountInput(receipt.amountCents),
    KIND_LABELS[receipt.kind],
    receipt.number ?? '',
    receipt.file ? 'oui' : 'non',
  ])
  // A byte order mark, so that spreadsheets read the accents right.
  return `\uFEFF${[header, ...rows].map((row) => row.map(csvField).join(';')).join('\r\n')}\r\n`
}

export function receiptsArchive(receipts: Receipt[]) {
  const sorted = receipts.toSorted((first, second) => first.date.localeCompare(second.date))
  const taken = new Set<string>()
  const files: Record<string, Uint8Array> = { 'recus.csv': strToU8(table(sorted)) }
  for (const receipt of sorted) {
    if (receipt.file) files[fileName(receipt, receipt.file, taken)] = new Uint8Array(receipt.file.bytes)
  }
  return zipSync(files)
}
