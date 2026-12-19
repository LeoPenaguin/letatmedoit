import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import type { YearRecap } from '#lib/receipts/recap.ts'
import YearSection from './YearSection.svelte'

const recap: YearRecap = {
  taxYear: 2023,
  totalCents: 15_000,
  status: 'claimable',
  result: { boxes: [{ box: '7UF', amountCents: 15_000 }], reductionCents: 9900, carryOverCents: 0 },
  message: "Pas encore déclaré ? Tu peux encore le réclamer jusqu'au 31 décembre 2026.",
  receipts: [
    {
      id: 'r2',
      organization: 'Croix-Rouge',
      kind: 'generalInterest',
      amountCents: 10_000,
      date: '2023-11-02',
      box: '7UF',
    },
    { id: 'r1', organization: 'WWF', kind: 'generalInterest', amountCents: 5000, date: '2023-02-01', box: '7UF' },
  ],
}

test('says what the year takes off the tax, what to do and in which box', async () => {
  await render(YearSection, { props: { recap, ondeclared: vi.fn(), onundeclared: vi.fn() } })
  await expect.element(page.getByRole('heading', { level: 2, name: 'Dons 2023' })).toBeVisible()
  await expect.element(page.getByText('99,00 €')).toBeVisible()
  await expect.element(page.getByText('de réduction')).toBeVisible()
  await expect.element(page.getByText(recap.message)).toBeVisible()
  await expect.element(page.getByText('Case 7UF', { exact: true })).toBeVisible()
  await expect
    .element(page.getByRole('link', { name: 'Comment faire, pas à pas' }))
    .toHaveAttribute('href', '/annee/2023')
})

test('lists every box of a year that has several', async () => {
  const boxes = [
    { box: '7UD', amountCents: 5000 },
    { box: '7UF', amountCents: 10_000 },
  ]
  await render(YearSection, {
    props: {
      recap: { ...recap, result: { boxes, reductionCents: 9000, carryOverCents: 0 } },
      ondeclared: vi.fn(),
      onundeclared: vi.fn(),
    },
  })
  await expect.element(page.getByText('Cases 7UD, 7UF')).toBeVisible()
})

test('shows one line per receipt, each leading to its correction', async () => {
  await render(YearSection, { props: { recap, ondeclared: vi.fn(), onundeclared: vi.fn() } })
  await expect.element(page.getByRole('link', { name: 'Croix-Rouge' })).toHaveAttribute('href', '/recu/r2')
  expect(page.getByRole('heading', { level: 3 }).elements()).toHaveLength(2)
  await expect.element(page.getByRole('link', { name: 'WWF' })).toHaveAttribute('href', '/recu/r1')
  await expect.element(page.getByText('Don du 2 novembre 2023')).toBeVisible()
  await expect.element(page.getByText('100,00 €')).toBeVisible()
})

test('calls back when the year is declared', async () => {
  const ondeclared = vi.fn()
  await render(YearSection, { props: { recap, ondeclared, onundeclared: vi.fn() } })
  await page.getByRole('button', { name: "J'ai déclaré ces dons" }).click()
  expect(ondeclared).toHaveBeenCalledOnce()
})

test('has nothing to do once declared', async () => {
  await render(YearSection, {
    props: { recap: { ...recap, status: 'declared' }, ondeclared: vi.fn(), onundeclared: vi.fn() },
  })
  await expect.element(page.getByText('99,00 €')).toBeVisible()
  await expect.element(page.getByText('Case 7UF')).not.toBeInTheDocument()
  await expect.element(page.getByRole('link', { name: 'Comment faire, pas à pas' })).not.toBeInTheDocument()
  await expect.element(page.getByRole('button', { name: "J'ai déclaré ces dons" })).not.toBeInTheDocument()
})

test('keeps the receipts of a year too late, without reduction nor box', async () => {
  await render(YearSection, {
    props: {
      recap: { ...recap, status: 'tooLate', result: undefined },
      ondeclared: vi.fn(),
      onundeclared: vi.fn(),
    },
  })
  await expect.element(page.getByRole('link', { name: 'WWF' })).toBeVisible()
  await expect.element(page.getByText(/de réduction/u)).not.toBeInTheDocument()
  await expect.element(page.getByText(/^Cases? /u)).not.toBeInTheDocument()
})

test('shows how many days are left', async () => {
  await render(YearSection, {
    props: { recap: { ...recap, countdown: 'Plus que 17 jours.' }, ondeclared: vi.fn(), onundeclared: vi.fn() },
  })
  await expect.element(page.getByText('Plus que 17 jours.')).toBeVisible()
})

test('lets the person undo a year declared by mistake', async () => {
  const onundeclared = vi.fn()
  await render(YearSection, { props: { recap: { ...recap, status: 'declared' }, ondeclared: vi.fn(), onundeclared } })
  await page.getByRole('button', { name: 'Finalement, pas encore déclaré' }).click()
  expect(onundeclared).toHaveBeenCalledOnce()
})

test('offers no undo for a year still going on', async () => {
  await render(YearSection, {
    props: { recap: { ...recap, status: 'ongoing' }, ondeclared: vi.fn(), onundeclared: vi.fn() },
  })
  await expect.element(page.getByRole('button', { name: 'Finalement, pas encore déclaré' })).not.toBeInTheDocument()
})
