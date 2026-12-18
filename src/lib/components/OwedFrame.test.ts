import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test } from 'vitest'
import type { OwedSummary } from '#lib/receipts/owed.ts'
import OwedFrame from './OwedFrame.svelte'

const summary: OwedSummary = {
  years: [
    { taxYear: 2026, status: 'ongoing', boxes: ['7UF'], reductionCents: 660 },
    { taxYear: 2025, status: 'declared', boxes: ['7UF'], reductionCents: 2904 },
    { taxYear: 2024, status: 'claimable', boxes: ['7UD', '7UF'], reductionCents: 4147 },
  ],
  totalCents: 4807,
  urgent: { taxYear: 2024, status: 'claimable', countdown: 'Plus que 378 jours.' },
}

test('says what the State owes, year by year, with the box to fill', async () => {
  await render(OwedFrame, { props: { summary } })
  await expect.element(page.getByRole('heading', { level: 1, name: "L'État te doit" })).toBeVisible()
  const rows = [...document.querySelectorAll('tbody tr')].map((row) => row.textContent.replace(/\s+/gu, ' ').trim())
  expect(rows).toEqual(['2026Déclarer 7UF 6,60 €', '2025[X] Déclaré 29,04 €', '2024Réclamer 7UD7UF 41,47 €'])
  await expect.element(page.getByText('Réclamer 2024 : plus que 378 jours.')).toBeVisible()
})

test('reads the total once to screen readers, and boxes each figure on screen', async () => {
  await render(OwedFrame, { props: { summary } })
  expect(document.querySelector('.sr-only')?.textContent).toBe('48,07\u00a0€')
  expect(document.querySelectorAll('[aria-hidden="true"] .border-2')).toHaveLength(4)
})

test('shows no countdown when no deadline is near', async () => {
  await render(OwedFrame, { props: { summary: { ...summary, urgent: undefined } } })
  await expect.element(page.getByText(/plus que/u)).not.toBeInTheDocument()
})

test('names the declaration when it is the next deadline', async () => {
  await render(OwedFrame, {
    props: { summary: { ...summary, urgent: { taxYear: 2025, status: 'toDeclare', countdown: "Plus qu'un jour." } } },
  })
  await expect.element(page.getByText("Déclarer 2025 : plus qu'un jour.")).toBeVisible()
})
