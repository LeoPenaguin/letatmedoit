// Finds the fields of a tax receipt in its text. Pure: the text comes from pdf.js now, from OCR later.
import { parseEuros } from '#lib/format.ts'
import type { DonationKind } from '#lib/tax/types.ts'

export type ReadFields = {
  organization?: string
  amountCents?: number
  date?: string // YYYY-MM-DD
  kind?: DonationKind
  number?: string // the receipt number, unique for each organization
}

const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
]

// The value after the first of these labels found, on the same line: « Nom ou dénomination : Les Amis du Square ».
function valueAfter(text: string, labels: string[]): string | undefined {
  for (const label of labels) {
    const value = new RegExp(`${label}\\s*:\\s*(.+)`, 'iu').exec(text)?.[1]?.trim()
    if (value) return value
  }
  return undefined
}

const pad = (value: number) => String(value).padStart(2, '0')

// "05/11/2025", "5-11-2025", "2 février 2026", "1er mars 2026" → YYYY-MM-DD.
export function parseFrenchDate(text: string): string | undefined {
  const numeric = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/u.exec(text)
  if (numeric) return `${numeric[3]}-${pad(Number(numeric[2]))}-${pad(Number(numeric[1]))}`
  const written = /(\d{1,2})(?:er)?\s+([a-zéû]+)\s+(\d{4})/iu.exec(text)
  const month = written ? MONTHS.indexOf(written[2].toLowerCase()) : -1
  if (!written || month < 0) return undefined
  return `${written[3]}-${pad(month + 1)}-${pad(Number(written[1]))}`
}

function findAmount(text: string): number | undefined {
  const match = /(?:la somme de|montant du don|montant)\s*:?\s*\**\s*([\d\s.,]+?)\s*\**\s*(?:€|euros)/iu.exec(text)
  return match ? parseEuros(match[1]) : undefined
}

// 75 %: CGI art. 200, 1 ter, cited by the receipt or its purpose; 66 %: any other receipt under art. 200.
function findKind(text: string): DonationKind | undefined {
  if (/200[\s-]*1\s*ter|1\s*ter de l['’]article 200|personnes en difficulté/iu.test(text)) return 'personsInNeed'
  if (/articles?\s+200\b|200 du CGI/iu.test(text)) return 'generalInterest'
  return undefined
}

// « Numéro d'ordre du reçu : 2026-0042 », « Reçu n° PS-2025-11873 », « Reçu fiscal n° 98765-2026 ».
const findNumber = (text: string) =>
  /(?:numéro d['’]ordre du reçu|reçu(?: fiscal)? n°)\s*:?\s*([a-z\d][\w-]*)/iu.exec(text)?.[1]

export function parseReceipt(text: string): ReadFields {
  const date = valueAfter(text, ['Date du versement ou du don', 'Date du don', 'Date du paiement', 'Date du versement'])
  return {
    organization: valueAfter(text, ['Nom ou dénomination', 'Association', 'Bénéficiaire']),
    amountCents: findAmount(text),
    date: date && parseFrenchDate(date),
    kind: findKind(text),
    number: findNumber(text),
  }
}
