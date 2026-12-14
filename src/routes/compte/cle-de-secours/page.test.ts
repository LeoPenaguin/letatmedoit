import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { goto } from '$app/navigation'
import { storeWrappedKeys } from '#lib/account/keys.ts'
import { createKeys, unlockWithSecretCode, type NewKeys, type WrappedKeys } from '#lib/crypto/keys.ts'
import { getAccountKey } from '#lib/sync/accountKey.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ goto: vi.fn() }))
vi.mock('#lib/account/keys.ts', () => ({ storeWrappedKeys: vi.fn() }))

const KDF_TIMEOUT_MS = 30_000

let existing: NewKeys
beforeAll(async () => {
  existing = await createKeys('une petite phrase')
}, KDF_TIMEOUT_MS)

beforeEach(() => {
  vi.mocked(goto).mockClear()
  vi.mocked(storeWrappedKeys).mockReset()
})

const renderWith = (wrapped?: WrappedKeys) => render(Page, { props: { data: { wrapped }, params: {} } })

async function replaceCode(recoveryKey: string, code = 'mon nouveau code', confirmation = code) {
  await renderWith(existing.wrapped)
  await page.getByLabelText('Ta clé de secours').fill(recoveryKey)
  await page.getByLabelText('Ton nouveau code secret').fill(code)
  await page.getByLabelText('Retape-le').fill(confirmation)
  await page.getByRole('button', { name: 'Enregistrer mon nouveau code' }).click()
}

test(
  'replaces the forgotten secret code with the recovery key',
  async () => {
    await replaceCode(existing.recoveryKey.toLowerCase())
    await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
    const [[wrapped]] = vi.mocked(storeWrappedKeys).mock.calls
    expect(await unlockWithSecretCode(wrapped, 'mon nouveau code')).toEqual(existing.accountKey)
    expect(getAccountKey()).toEqual(existing.accountKey)
  },
  KDF_TIMEOUT_MS,
)

test(
  'refuses a recovery key that does not match',
  async () => {
    await replaceCode(existing.recoveryKey.replace(/^\w/u, (first) => (first === '0' ? '1' : '0')))
    await expect
      .element(page.getByRole('alert'))
      .toHaveTextContent('Cette clé de secours ne correspond pas. Vérifie chaque groupe de caractères.')
    expect(storeWrappedKeys).not.toHaveBeenCalled()
  },
  KDF_TIMEOUT_MS,
)

test(
  'says when the new code could not be kept',
  async () => {
    vi.mocked(storeWrappedKeys).mockRejectedValue(new Error('offline'))
    await replaceCode(existing.recoveryKey)
    await expect
      .element(page.getByRole('alert'))
      .toHaveTextContent("Ton nouveau code n'a pas pu être enregistré. Vérifie ta connexion, puis réessaie.")
  },
  KDF_TIMEOUT_MS,
)

test('checks the new code before anything else', async () => {
  await replaceCode(existing.recoveryKey, 'court')
  await expect.element(page.getByRole('alert')).toHaveTextContent('Ton code secret doit faire 12 caractères au moins.')
})

test('sends to the secret code choice when there is none yet', async () => {
  await renderWith()
  await expect
    .element(page.getByRole('link', { name: 'Choisir mon code secret' }))
    .toHaveAttribute('href', '/compte/code-secret')
})
