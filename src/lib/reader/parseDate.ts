// Dates as receipts write them, in figures or in words, turned into YYYY-MM-DD. Pure.

// Folded (no accents) and cut to 3 letters, which also covers « févr. », « sept » and an accent lost by OCR.
const MONTHS = ['jan', 'fev', 'mar', 'avr', 'mai', 'jui', 'jul', 'aou', 'sep', 'oct', 'nov', 'dec']

const pad = (value: number) => String(value).padStart(2, '0')

function toDate(day: number, month: number, year: number) {
  const fullYear = year < 100 ? 2000 + year : year
  const date = new Date(Date.UTC(fullYear, month - 1, day))
  // 31/02 rolls over to March: not a date.
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined
  return `${String(fullYear)}-${pad(month)}-${pad(day)}`
}

function monthNumber(word: string) {
  const folded = word.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  // « juin » and « juillet » share their first 3 letters.
  if (folded.startsWith('juil')) return 7
  const index = MONTHS.indexOf(folded.slice(0, 3))
  return index < 0 || index === 6 ? undefined : index + 1
}

// Each kind of date, with how to read its parts. Figures boxed one by one on a Cerfa come out as « 1 2 0 3 2 0 2 6 ».
const FORMATS: { pattern: RegExp; read: (match: RegExpExecArray) => string | undefined }[] = [
  {
    pattern: /(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/gu,
    read: (match) => toDate(Number(match[3]), Number(match[2]), Number(match[1])),
  },
  {
    pattern: /(?<!\d)(\d{1,2})\s?[/.-]\s?(\d{1,2})\s?[/.-]\s?(\d{4}|\d{2})(?!\d)/gu,
    read: (match) => toDate(Number(match[1]), Number(match[2]), Number(match[3])),
  },
  {
    pattern: /(?<!\d)(\d{1,2})(?:er)?\s+([a-zéèûô]{3,9})\.?\s+(\d{4})(?!\d)/giu,
    read: (match) => {
      const month = monthNumber(match[2])
      return month === undefined ? undefined : toDate(Number(match[1]), month, Number(match[3]))
    },
  },
  {
    pattern:
      /(?<![\d ])(\d)\s(\d)\s(\d)\s(\d)\s(\d)\s(\d)\s(\d)\s(\d)(?![ \d])|(?<!\d)(\d{2})\s(\d{2})\s(\d{4})(?!\d)/gu,
    read: (match) => {
      const digits = match.slice(1, 9).join('') || match.slice(9).join('')
      return toDate(Number(digits.slice(0, 2)), Number(digits.slice(2, 4)), Number(digits.slice(4)))
    },
  },
]

// Every date written in the text, in the order they appear.
export function findDates(text: string): string[] {
  const found: { index: number; date: string }[] = []
  for (const { pattern, read } of FORMATS) {
    for (const match of text.matchAll(pattern)) {
      const date = read(match)
      if (date) found.push({ index: match.index, date })
    }
  }
  return found.sort((first, second) => first.index - second.index).map(({ date }) => date)
}

// The date of a value: the first one, or the last of a period « du 01/01/2025 au 31/12/2025 » (a yearly receipt
// counts in the year it ends).
export function findDate(text: string): string | undefined {
  const dates = findDates(text)
  return /\bau\b/iu.test(text) ? dates.at(-1) : dates[0]
}

export const parseFrenchDate = findDate
