// Finds the fields of a tax receipt in its text, from pdf.js or from text recognition. Pure.
// There is no national format: each organization lays out its receipt as it likes, the Cerfa 11580 being only a
// model. So each field is looked for by its usual labels first, with the value on the same line or the next one,
// then by weaker clues. What is found prefills a form that the person checks: a wrong guess costs a correction,
// a missing field costs typing it.
import { parseEuros } from '#lib/format.ts'
import type { DonationKind } from '#lib/tax/types.ts'
import { findDate, findDates } from './parseDate.ts'

export { parseFrenchDate } from './parseDate.ts'

export type ReadFields = {
  organization?: string
  amountCents?: number
  date?: string // YYYY-MM-DD
  kind?: DonationKind
  number?: string // the receipt number: a unique, chronological number chosen by the organization
}

// Same text without accents, so that « Denomination » read by OCR matches « Dénomination ». Each letter keeps its
// length, so a position found in the folded text is the same in the original.
function fold(text: string) {
  return text.replace(/\P{ASCII}/gu, (letter) => {
    const base = letter.normalize('NFD').replace(/\p{M}/gu, '')
    return base.length === letter.length ? base : letter
  })
}

// Accents joined to their letter, unusual spaces and quotes made ordinary; three spaces or more (a column gap) kept as two.
const normalize = (text: string) =>
  text
    .normalize('NFC')
    .replace(/[\u00a0\u2007\u202f\t]/gu, ' ')
    .replace(/[’‘`´]/gu, "'")
    .replace(/ {3,}/gu, '  ')

const toLines = (text: string) =>
  normalize(text)
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean)

// Punctuation that frames a value on a form: « : », dots and underscores to write on, stars around an amount.
const cleanValue = (value: string) => value.replace(/^[\s:.…_*•-]+|[\s:.…_*•]+$/gu, '')

// A line that is itself a label waiting for its value, like « Adresse : » or « Bénéficiaire des versements ».
const isLabel = (line: string) => /^[^\d:]{2,50}:|:$/u.test(line)

// A label at the start of a line (after a bullet or a box), then « : », a column gap or the end of the line.
const labelPattern = (label: string) => new RegExp(`^[\\s•*\\-\\[\\]x]*(?:${label})\\s*(?::|  |$)\\s*(.*)$`, 'iu')

// The value after the first label found: on its line, or on the next line when the label stands alone.
export function valueAfter(lines: string[], labels: string[]): string | undefined {
  for (const label of labels) {
    const pattern = labelPattern(label)
    for (const [index, line] of lines.entries()) {
      const match = pattern.exec(fold(line))
      if (!match) continue
      const value = cleanValue(line.slice(line.length - match[1].length))
      if (value) return value
      const next = lines[index + 1]
      if (next && !isLabel(next)) return cleanValue(next)
    }
  }
  return undefined
}

// Labels in folded text (no accents), most precise first. « n° » is often read as « no », « n* » or « n'° ».
const NUMBER_SIGN = "n(?:°|º|o|\\*|')\\.?|num(?:ero|\\.)?"

const ORGANIZATION_LABELS = [
  'nom ou denomination',
  'denomination(?: sociale)?',
  "nom de l'(?:organisme|association)",
  'organisme beneficiaire',
  'beneficiaire',
  'association',
  'fondation',
  'organisme',
  'raison sociale',
]

// Words that open the name of a charity, for a receipt that does not label it.
const ORGANIZATION_WORDS =
  /^(?:l'|la |le |les )?(?:association|fondation|fonds de dotation|federation|comite|ligue|secours|restos?|croix|oeuvre|institut|union|amis)\b/iu
// Lines that look like a charity name but describe its status or its legal basis instead.
const NOT_A_NAME = /reconnue|utilite|ou fondation|d'interet|article|cgi|organisme d|donateur|beneficiaire|loi /iu

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// « L'association Les Amis du Square certifie avoir reçu… »
const CERTIFIES = /^(.{3,80}?)\s+(?:certifie|reconnait|atteste|declare)\b/iu

function findOrganization(lines: string[]) {
  const labelled = valueAfter(lines, ORGANIZATION_LABELS)
  if (labelled && !NOT_A_NAME.test(fold(labelled))) return labelled
  for (const line of lines) {
    const subject = CERTIFIES.exec(fold(line))?.[1]
    if (subject && !/^(?:le|la) beneficiaire$|^l'organisme$/iu.test(subject))
      return capitalize(line.slice(0, subject.length).replace(/^(?:l'|la |le )(?=association|fondation)/iu, ''))
  }
  return lines.find((line) => ORGANIZATION_WORDS.test(fold(line)) && !NOT_A_NAME.test(fold(line)))
}

// « 1 200,00 », « 1.200,00 », « 1200.50 » → cents.
function toCents(figures: string) {
  const compact = figures.replace(/\s/gu, '')
  return parseEuros(/,\d{1,2}$/u.test(compact) ? compact.replace(/\./gu, '') : compact)
}

const AMOUNT = String.raw`\**\s*(\d[\d\s.,]*?)\s*\**\s*(?:€|euros?\b|eur\b)`
const AMOUNT_LABEL = new RegExp(
  `(?:la somme de|somme en chiffres|montant (?:total |global )?(?:du |des )?(?:don|versement)s?|montant|total des dons|total)\\s*:?\\s*${AMOUNT}`,
  'iu',
)

// The labelled amount, or the only amount in euros written on the receipt.
function findAmount(text: string) {
  const labelled = AMOUNT_LABEL.exec(fold(text))?.[1]
  if (labelled) return toCents(labelled)
  const amounts = new Set([...fold(text).matchAll(new RegExp(AMOUNT, 'giu'))].map((match) => toCents(match[1])))
  return amounts.size === 1 ? [...amounts][0] : undefined
}

const DATE_LABELS = [
  'date du versement ou du don',
  'dates? d(?:u|es|e) (?:versements?|dons?|paiements?|reglements?|encaissements?)',
  'date de (?:versement|paiement|reglement|reception|l.encaissement)',
  'date',
]

// Lines dated for another reason than the gift: signature, issue of the receipt.
const NOT_THE_GIFT =
  /fait a|fait le|signature|edite|emis|etabli|date d'emission|date du recu|imprime|ne\(e\) le|ne le/iu

// The labelled date; « le 12/03/2026 » after « don » or « versement »; or the only date left once those of the
// signature and of the issue are set aside.
function findGiftDate(lines: string[]) {
  const labelled = valueAfter(lines, DATE_LABELS)
  const fromLabel = labelled && findDate(labelled)
  if (fromLabel) return fromLabel
  const text = fold(lines.join('\n'))
  const nearGift = /(?:don|versement|paiement)s?\s+(?:effectue(?:e?s)?\s+)?(?:du|le|en date du)\s+(.{6,40})/iu.exec(
    text,
  )?.[1]
  const fromGift = nearGift && findDate(nearGift)
  if (fromGift) return fromGift
  const dates = new Set(lines.filter((line) => !NOT_THE_GIFT.test(fold(line))).flatMap(findDates))
  return dates.size === 1 ? [...dates][0] : undefined
}

// 75 %: CGI art. 200, 1 ter, cited by the receipt or its purpose; 66 %: any other receipt under art. 200.
function findKind(text: string): DonationKind | undefined {
  const folded = fold(normalize(text))
  if (/200[\s-]*1\s*ter|1\s*ter de l'article 200|personnes en difficulte|loi coluche/iu.test(folded))
    return 'personsInNeed'
  if (/articles?\s+200\b|200 du (?:code general des impots|cgi)/iu.test(folded)) return 'generalInterest'
  return undefined
}

const NUMBER_LABELS = [
  `(?:${NUMBER_SIGN}|numero) d'ordre(?: du recu)?`,
  `(?:${NUMBER_SIGN}|numero) (?:du|de) recu(?: fiscal)?`,
  `recu(?: fiscal)?(?: recapitulatif)?(?: de dons?)?\\s*(?:${NUMBER_SIGN}|numero)`,
  `(?:reference|ref\\.?) du recu`,
]
// A receipt number holds at least one figure: « 2026-0042 », « PS-2025-11873 », « 2026/42 », « A 1534 ».
const NUMBER_VALUE = /^((?:[a-z]{1,4}\s)?[a-z\d][\w/.-]*\d[\w/.-]*|\d+)/iu

const INLINE_NUMBER = new RegExp(`(?:${NUMBER_LABELS.join('|')})\\s*:?\\s*(\\S.*)$`, 'iu')

// What follows a number label in the middle of a line: « REÇU FISCAL N° 2026-0042 » follows the title on many receipts.
function inlineNumber(line: string) {
  const rest = INLINE_NUMBER.exec(fold(line))?.[1]
  return rest && line.slice(line.length - rest.length)
}

function findNumber(lines: string[]) {
  const value = valueAfter(lines, NUMBER_LABELS) ?? lines.map(inlineNumber).find(Boolean)
  return value && NUMBER_VALUE.exec(value)?.[1].replace(/[./-]+$/u, '')
}

// Whether anything at all was read: otherwise the person is told to type the receipt.
export const readSomething = ({ organization, amountCents, date, kind, number }: ReadFields) =>
  [organization, amountCents, date, kind, number].some((value) => value !== undefined)

export function parseReceipt(text: string): ReadFields {
  const lines = toLines(text)
  return {
    organization: findOrganization(lines),
    amountCents: findAmount(lines.join('\n')),
    date: findGiftDate(lines),
    kind: findKind(text),
    number: findNumber(lines),
  }
}
