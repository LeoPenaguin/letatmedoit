import { formatDate, formatDay, formatEuros } from '@letatmedoit/core/format/format.ts'
import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
import { donationReduction, schemeOf } from '@letatmedoit/core/tax/compute.ts'
import { rulesFor } from '@letatmedoit/core/tax/rules/index.ts'
import { isOwing, owedCents, summarizeYears, type YearSummary } from '@letatmedoit/core/tax/years.ts'
import { yearText } from './yearText.ts'

// Under this many days, a deadline is shown as urgent.
const URGENT_DAYS = 30
const DAY_MS = 86_400_000

const daysUntil = (date: string, today: string) => Math.round((Date.parse(date) - Date.parse(today)) / DAY_MS)
const dayAfter = (date: string) => new Date(Date.parse(date) + DAY_MS).toISOString().slice(0, 10)

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0)

// The last day to act for a year, once there is something to do and a day is known.
function deadlineOf({ status, rules }: YearSummary) {
  if (status === 'claimable') return rules?.claimDeadline.date
  if (status === 'correctOnline') return rules?.onlineCorrection?.to
  return status === 'toDeclare' ? rules?.declarationDeadline?.date : undefined
}

// « À réclamer, 5 jours », for the year's heading in the list.
export function yearState(year: YearSummary, today: string) {
  const { short } = yearText(year)
  const deadline = deadlineOf(year)
  const days = deadline === undefined ? undefined : daysUntil(deadline, today)
  if (days === undefined || days > URGENT_DAYS) return { text: short, urgent: false }
  const left = days === 0 ? 'dernier jour' : `${String(days)} jour${days > 1 ? 's' : ''}`
  return { text: `${short}, ${left}`, urgent: true }
}

export type Todo = { year: YearSummary; title: string; when: string; urgent: boolean; ready: boolean }

const VERBS = { claimable: 'Réclamer', correctOnline: 'Ajouter' } as Partial<Record<YearSummary['status'], string>>

function todoOf(year: YearSummary, today: string): Todo {
  const { status, taxYear, rules } = year
  const deadline = deadlineOf(year)
  const { urgent } = yearState(year, today)
  let when = `Au printemps ${String(rules?.declaredIn ?? taxYear + 1)}`
  if (deadline) when = `Jusqu'au ${formatDate(deadline)}`
  // Only a claim is lost for good: a missed declaration can still be claimed.
  if (deadline && urgent && status === 'claimable') when = `Le ${formatDay(dayAfter(deadline))}, ce sera trop tard.`
  if (status === 'correctOnline') when += ', en corrigeant votre déclaration'
  const title = `${VERBS[status] ?? 'Déclarer'} les dons ${String(taxYear)}`
  return { year, title, when, urgent, ready: status !== 'ongoing' }
}

// What to do for each year that waits, the most urgent first, then the years still going on.
export function todosOf(years: YearSummary[], today: string): Todo[] {
  const rank = ({ year, ready }: Todo) => {
    if (!ready) return `9999-${String(year.taxYear)}`
    return deadlineOf(year) ?? `${String(year.rules?.declaredIn ?? year.taxYear + 1)}-12-31`
  }
  return years
    .filter(isOwing)
    .map((year) => todoOf(year, today))
    .toSorted((first, second) => rank(first).localeCompare(rank(second)))
}

// The same, for one donation: also says when nothing is left to do.
export function nextStepOf(year: YearSummary, today: string): Pick<Todo, 'title' | 'when' | 'urgent' | 'ready'> {
  if (isOwing(year)) {
    const todo = todoOf(year, today)
    if (todo.ready) return todo
    return { ...todo, title: `À déclarer ${todo.when.replace('Au', 'au')}`, when: 'Rien à faire avant.' }
  }
  const { short, long } = yearText(year)
  return { title: short, when: long.replace(`${short}. `, ''), urgent: false, ready: year.status === 'declared' }
}

// What a donation gives back, while its receipt is being checked.
export function estimateOf(receipt: Receipt, today: string) {
  const year = receipt.date.slice(0, 4)
  const filed = `Classé dans les dons ${year}.`
  const rules = rulesFor(Number(year))
  const scheme = rules && schemeOf(receipt, rules)
  if (!scheme) return { percent: 0, text: `Pas encore calculé : aucune règle ne couvre ce don à cette date. ${filed}` }
  if (summarizeYears([receipt], today, new Set())[0]?.status === 'tooLate')
    return { percent: 0, text: `Le délai pour réclamer est dépassé. ${filed}` }
  return {
    percent: scheme.ratePercent,
    backCents: donationReduction(receipt, rules),
    text: `${String(scheme.ratePercent)} % de ${formatEuros(receipt.amountCents)}. ${filed}`,
  }
}

export function detailsOf(receipt: Receipt, { rules }: YearSummary) {
  const scheme = rules && schemeOf(receipt, rules)
  const toConfirm = receipt.kindToConfirm ? ', à confirmer' : ''
  const provisional = scheme?.source.status === 'provisional' ? ', provisoire' : ''
  return [
    { name: 'Somme donnée', value: formatEuros(receipt.amountCents) },
    { name: 'Date du don', value: formatDate(receipt.date) },
    { name: 'Taux', value: scheme && `${String(scheme.ratePercent)} %${toConfirm}` },
    { name: 'Reçu n°', value: receipt.number },
    { name: 'Case à remplir', value: scheme && `${scheme.box}${provisional}` },
  ].flatMap(({ name, value }) => (value ? [{ name, value }] : []))
}

// What the State pays back of what was given, year by year. Nothing once it is too late, and no figure at all for a
// year without rules, nor for a donation no rule covers.
export function sharesOf(years: YearSummary[]) {
  return years.flatMap(({ taxYear, status, result, receipts }) => {
    if (!result) return []
    const givenCents = sum(receipts.map(({ amountCents }) => amountCents))
    const uncomputedCents = sum(result.uncomputed.map(({ amountCents }) => amountCents))
    const stateCents = status === 'tooLate' ? 0 : result.reductionCents
    return givenCents === uncomputedCents ? [] : [{ taxYear, stateCents, givenCents: givenCents - uncomputedCents }]
  })
}

export function totalsOf(years: YearSummary[]) {
  const shares = sharesOf(years)
  const stateCents = sum(shares.map((share) => share.stateCents))
  const givenCents = sum(shares.map((share) => share.givenCents))
  return {
    owedCents: owedCents(years),
    stateCents,
    statePercent: givenCents === 0 ? undefined : Math.round((100 * stateCents) / givenCents),
  }
}

// What each donation gives back, and whether the year's total is another amount: ceilings and rounding.
export function donationsOf({ receipts, rules, result }: YearSummary) {
  const donations = receipts.map((receipt) => ({
    receipt,
    backCents: rules && donationReduction(receipt, rules),
  }))
  const total = sum(donations.map(({ backCents }) => backCents ?? 0))
  return { donations, otherTotalCents: result && result.reductionCents !== total ? result.reductionCents : undefined }
}

// « Cantine des Lilas » → CL, « Emmaüs » → EM.
export function initialsOf({ organization }: Pick<Receipt, 'organization'>) {
  const words = organization.match(/[\p{L}\p{N}]+/gu) ?? []
  const [first = '', last = ''] = [words.at(0), words.length > 1 ? words.at(-1) : undefined]
  return (last ? `${first.slice(0, 1)}${last.slice(0, 1)}` : first.slice(0, 2)).toLocaleUpperCase('fr-FR')
}
