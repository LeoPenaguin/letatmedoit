// French formats for what the person reads and types.

const EUROS = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
// Dates are YYYY-MM-DD strings, read as UTC midnight: format them in UTC so the day never shifts.
// « 420 € », and « 420,50 € » when there are cents.
const SHORT_EUROS = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  trailingZeroDisplay: 'stripIfInteger',
})
const LONG_DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' })

const DAY = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })

export const formatEuros = (cents: number) => EUROS.format(cents / 100)

export const formatShortEuros = (cents: number) => SHORT_EUROS.format(cents / 100)

// Cents as typed in an amount field: 1250 → "12,50".
export const formatAmountInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',')

// French says « 1er janvier », which Intl does not write.
const first = (text: string) => text.replace(/^1(?= )/u, '1er')

export const formatDate = (date: string) => first(LONG_DATE.format(new Date(date)))

// « 12 décembre », where the year is already said.
export const formatDay = (date: string) => first(DAY.format(new Date(date)))

// A date as typed in a field: 2025-03-12 → 12/03/2025.
export const formatDateInput = (date: string) => date.split('-').toReversed().join('/')

// Today as YYYY-MM-DD in the person's own time zone (the Swedish locale writes dates that way).
export const today = () => new Date().toLocaleDateString('sv-SE')

// "50", "12,50", "12.5", "1 200 €" → cents. Undefined when it is not a positive amount with at most 2 decimals.
export function parseEuros(text: string): number | undefined {
  const normalized = text.replace(/[\s€]/gu, '').replace(',', '.')
  if (!/^\d+(?:\.\d{1,2})?$/u.test(normalized)) return undefined
  const cents = Math.round(Number(normalized) * 100)
  return cents > 0 ? cents : undefined
}
