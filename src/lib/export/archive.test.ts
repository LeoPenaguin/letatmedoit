import { strFromU8, unzipSync } from 'fflate'
import { expect, test } from 'vitest'
import type { Receipt } from '#lib/receipts/store.ts'
import { receiptsArchive } from './archive.ts'

const file = (name: string, byte: number) => ({ name, type: 'application/pdf', bytes: new Uint8Array([byte]).buffer })

const receipts: Receipt[] = [
  {
    id: 'b',
    organization: 'Restos du cœur',
    kind: 'personsInNeed',
    amountCents: 5000,
    date: '2025-11-02',
    file: file('recu.pdf', 2),
  },
  {
    id: 'a',
    organization: 'WWF',
    kind: 'generalInterest',
    amountCents: 1250,
    date: '2024-03-01',
    number: 'R-12',
    file: file('scan.jpg', 1),
  },
  { id: 'c', organization: 'Asso "Le Square" / Paris', kind: 'generalInterest', amountCents: 100, date: '2025-12-01' },
]

test('puts each file under its year, named by date and organization', () => {
  const files = unzipSync(receiptsArchive(receipts))
  expect(Object.keys(files).toSorted()).toEqual([
    '2024/2024-03-01 WWF.jpg',
    '2025/2025-11-02 Restos du cœur.pdf',
    'recus.csv',
  ])
  expect(files['2024/2024-03-01 WWF.jpg']).toEqual(new Uint8Array([1]))
})

test('lists every receipt in a table for spreadsheets, those typed by hand too', () => {
  const bytes = unzipSync(receiptsArchive(receipts))['recus.csv']
  expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]) // byte order mark: spreadsheets read the accents right
  const table = strFromU8(bytes) // the decoder drops the mark
  expect(table.split('\r\n')).toEqual([
    '"Date";"Organisme";"Montant (€)";"Type de don";"Numéro du reçu";"Fichier"',
    '"2024-03-01";"WWF";"12,50";"Intérêt général (66 %)";"R-12";"oui"',
    '"2025-11-02";"Restos du cœur";"50,00";"Personnes en difficulté (75 %)";"";"oui"',
    '"2025-12-01";"Asso ""Le Square"" / Paris";"1,00";"Intérêt général (66 %)";"";"non"',
    '',
  ])
})

test('keeps two receipts of the same day and organization apart, and cleans names', () => {
  const twice: Receipt[] = [
    { ...receipts[0], id: 'x' },
    { ...receipts[0], id: 'y' },
    { ...receipts[0], id: 'z', organization: 'A/B: "C"', file: file('sans-extension', 3) },
  ]
  expect(Object.keys(unzipSync(receiptsArchive(twice))).toSorted()).toEqual([
    '2025/2025-11-02 A-B- -C-.sans-extension',
    '2025/2025-11-02 Restos du cœur (2).pdf',
    '2025/2025-11-02 Restos du cœur.pdf',
    'recus.csv',
  ])
})
