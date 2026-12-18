import { clear, createStore } from 'idb-keyval'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import { goto } from '$app/navigation'
import { getDraft, listReceipts, saveDraft, saveReceipt, type Draft } from '#lib/receipts/store.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ goto: vi.fn() }))

const draft: Draft = {
  id: 'd1',
  fields: { organization: 'Secours populaire', amountCents: 2000, number: '2026-7' },
  file: { name: 'secours.pdf', type: 'application/pdf', bytes: new ArrayBuffer(4) },
  createdAt: '2026-12-18T10:00:00Z',
}

beforeEach(async () => {
  await clear(createStore('letatmedoit', 'local'))
  await saveDraft(draft)
  vi.mocked(goto).mockClear()
  return () => vi.restoreAllMocks()
})

const renderDraft = (shown: Draft) => render(Page, { props: { data: { draft: shown }, params: { id: shown.id } } })

test('starts from what was read, and turns the draft into a receipt once checked', async () => {
  await renderDraft(draft)
  await expect.element(page.getByRole('heading', { level: 1, name: 'Vérifie ton reçu' })).toBeVisible()
  await expect
    .element(page.getByText("J'ai prérempli ce que j'ai lu sur secours.pdf : vérifie et complète avant d'enregistrer."))
    .toBeVisible()
  await expect.element(page.getByLabelText('Organisme')).toHaveValue('Secours populaire')
  await expect.element(page.getByLabelText('Montant du don, en euros')).toHaveValue('20,00')
  await page.getByLabelText('Date du don').fill('2026-01-05')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
  expect(await listReceipts()).toMatchObject([
    { organization: 'Secours populaire', amountCents: 2000, number: '2026-7', file: { name: 'secours.pdf' } },
  ])
  expect(await getDraft('d1')).toBeUndefined()
})

test('keeps the draft when the person does not add a receipt twice', async () => {
  await saveReceipt({
    id: 'r1',
    organization: 'Secours populaire',
    kind: 'generalInterest',
    amountCents: 2000,
    date: '2026-01-05',
    number: '2026-7',
  })
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  await renderDraft(draft)
  await page.getByLabelText('Date du don').fill('2026-01-05')
  await page.getByRole('button', { name: 'Enregistrer' }).click()
  await vi.waitFor(() => expect(confirm).toHaveBeenCalled())
  expect(goto).not.toHaveBeenCalled()
  expect(await getDraft('d1')).toBeDefined()
})

test('says when nothing could be read on the file', async () => {
  await renderDraft({ ...draft, fields: {} })
  await expect
    .element(page.getByText("Je n'ai rien pu lire sur secours.pdf : remplis les champs à la main."))
    .toBeVisible()
  await expect.element(page.getByLabelText('Organisme')).toHaveValue('')
  await expect.element(page.getByLabelText('Montant du don, en euros')).toHaveValue('')
})

test('throws the draft away once confirmed', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
  await renderDraft(draft)
  await page.getByRole('button', { name: 'Jeter ce brouillon' }).click()
  expect(await getDraft('d1')).toBeDefined()
  await page.getByRole('button', { name: 'Jeter ce brouillon' }).click()
  await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
  expect(confirm).toHaveBeenCalledWith('Jeter ce brouillon ? Son fichier disparaîtra de cet appareil.')
  expect(await getDraft('d1')).toBeUndefined()
})
