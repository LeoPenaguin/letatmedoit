import { expect, test } from 'vitest'
import { parseReceipt } from './parseReceipt.ts'

test('finds nothing in a text that is not a receipt', () => {
  expect(parseReceipt('Lettre d’information\nMerci de votre fidélité.')).toEqual({
    organization: undefined,
    amountCents: undefined,
    date: undefined,
    kind: undefined,
    number: undefined,
  })
})

test('takes the first label found, and the amount next to « Montant »', () => {
  expect(parseReceipt('Bénéficiaire : Club de lecture\nMontant : 30 €\nDate du don : 03/04/2026')).toEqual({
    organization: 'Club de lecture',
    amountCents: 3000,
    date: '2026-04-03',
    kind: undefined,
    number: undefined,
  })
})

test('recognizes help to persons in need from the article cited', () => {
  expect(parseReceipt('Organisme visé au 1 ter de l’article 200 du CGI').kind).toBe('personsInNeed')
  expect(parseReceipt("Organisme visé au 1 ter de l'article 200 du CGI").kind).toBe('personsInNeed')
})

test('takes a value written on the line under its label', () => {
  expect(parseReceipt('Nom ou dénomination :\nRestos du Cœur de l’Ain\nAdresse : 2 rue Haute').organization).toBe(
    "Restos du Cœur de l'Ain",
  )
})

test('does not take the next label as the value of an empty one', () => {
  expect(parseReceipt('Nom ou dénomination :\nAdresse : 2 rue Haute').organization).toBeUndefined()
})

test('reads labels whose accents were lost by text recognition', () => {
  expect(
    parseReceipt('Numero d ordre du recu : 77\nNom ou denomination : Les Petits Freres\nDate du don : 3 fevrier 2026'),
  ).toMatchObject({ organization: 'Les Petits Freres', date: '2026-02-03' })
})

test('reads a value set apart from its label by a column gap', () => {
  expect(parseReceipt('Organisme bénéficiaire   Secours Montagnard\nDate   14/05/2026').organization).toBe(
    'Secours Montagnard',
  )
})

test('takes the name of the charity that certifies the gift when nothing labels it', () => {
  expect(parseReceipt("L'association Vélo Pour Tous certifie avoir reçu un don de 30 €").organization).toBe(
    'Association Vélo Pour Tous',
  )
  expect(parseReceipt('Le bénéficiaire certifie avoir reçu un don').organization).toBeUndefined()
})

test('falls back on a line that names a charity', () => {
  expect(parseReceipt('Merci !\nFondation des Bois Clairs\n17 rue Neuve').organization).toBe(
    'Fondation des Bois Clairs',
  )
  expect(parseReceipt("Association reconnue d'utilité publique").organization).toBeUndefined()
})

test('leaves out a labelled value that describes the status of the charity', () => {
  expect(parseReceipt("Association : reconnue d'utilité publique\nLigue des Randonneurs").organization).toBe(
    'Ligue des Randonneurs',
  )
})

test('reads amounts with thousands separators, odd spaces or figures boxed one by one', () => {
  expect(parseReceipt('Montant total des dons : 1.250,00 €').amountCents).toBe(125_000)
  expect(parseReceipt('Montant : 1\u202f200,00\u00a0€').amountCents).toBe(120_000)
  expect(parseReceipt('la somme de : 5 0 , 0 0 euros').amountCents).toBe(5000)
  expect(parseReceipt('Total : 80 EUR').amountCents).toBe(8000)
})

test('takes the only amount in euros of a receipt that does not label it', () => {
  expect(parseReceipt('Merci pour vos 45 € !').amountCents).toBe(4500)
  expect(parseReceipt('Don de 45 € puis de 20 €').amountCents).toBeUndefined()
})

test('dates the gift, not the signature', () => {
  expect(parseReceipt('Versement du 04/10/2025 par chèque\nFait à Lyon, le 10/01/2026').date).toBe('2025-10-04')
  expect(parseReceipt('Reçu de don\n07/07/2026\nFait à Lyon, le 10/01/2026').date).toBe('2026-07-07')
  expect(parseReceipt('Le 07/07/2026, puis le 08/07/2026').date).toBeUndefined()
})

test('dates a yearly receipt on the last day of the period it covers', () => {
  expect(parseReceipt('Date des versements : du 01/01/2025 au 31/12/2025').date).toBe('2025-12-31')
})

test('ignores a labelled value that holds no date', () => {
  expect(parseReceipt('Date du don : voir annexe\nDon effectué le 2 mars 2026').date).toBe('2026-03-02')
})

test('reads receipt numbers whatever their shape and label', () => {
  expect(parseReceipt('N° d’ordre : 2026/42').number).toBe('2026/42')
  expect(parseReceipt('REÇU FISCAL N° A 1534').number).toBe('A 1534')
  expect(parseReceipt('Reçu fiscal no. 00012.').number).toBe('00012')
  expect(parseReceipt('Numéro du reçu\nRF-2025-889').number).toBe('RF-2025-889')
  expect(parseReceipt('Référence du reçu : 4471').number).toBe('4471')
})

test('reads no receipt number from a label followed by words only', () => {
  expect(parseReceipt('Reçu n° : voir au dos').number).toBeUndefined()
  expect(parseReceipt('Cerfa n° 11580*05').number).toBeUndefined()
})

test('recognizes help to persons in need from the law that names it', () => {
  expect(parseReceipt('Don ouvrant droit à la réduction « loi Coluche »').kind).toBe('personsInNeed')
})

test('reads labels whose accents are stored apart from their letters', () => {
  expect(parseReceipt('Nom ou de\u0301nomination : Les Amis').organization).toBe('Les Amis')
})

test('keeps a name written in letters that have no plain form', () => {
  expect(parseReceipt('Nom ou dénomination : 한글 Association').organization).toBe('한글 Association')
})
