import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { goto } from '$app/navigation'
import { storeWrappedKeys } from '#lib/account/keys.ts'
import {
  createKeys,
  unlockWithRecoveryKey,
  unlockWithSecretCode,
  type NewKeys,
  type WrappedKeys,
} from '#lib/crypto/keys.ts'
import { getAccountKey } from '#lib/sync/accountKey.ts'
import Page from './+page.svelte'

vi.mock('$app/navigation', () => ({ goto: vi.fn() }))
vi.mock('#lib/account/keys.ts', () => ({ storeWrappedKeys: vi.fn() }))

// Argon2id over 64 MiB takes a moment in a browser.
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

async function chooseCode(code: string, confirmation = code) {
  await renderWith()
  await page.getByLabelText('Ton code secret').fill(code)
  await page.getByLabelText('Retape-le').fill(confirmation)
  await page.getByRole('button', { name: 'Continuer' }).click()
}

test(
  'creates the keys, shows the recovery key, then keeps the wrapped keys once it is noted',
  async () => {
    await chooseCode('mon code secret à moi')
    await expect.element(page.getByRole('heading', { level: 1, name: 'Ta clé de secours' })).toBeVisible()
    const recoveryKey = page
      .getByText(/^(?:[\dA-Z]{4}-){12}[\dA-Z]{4}$/u)
      .element()
      .textContent.trim()
    expect(storeWrappedKeys).not.toHaveBeenCalled()
    await page.getByLabelText("J'ai noté ma clé de secours dans un endroit sûr.").click()
    await page.getByRole('button', { name: 'Continuer' }).click()
    await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
    const [[wrapped]] = vi.mocked(storeWrappedKeys).mock.calls
    const accountKey = await unlockWithSecretCode(wrapped, 'mon code secret à moi')
    expect(getAccountKey()).toEqual(accountKey)
    expect(await unlockWithRecoveryKey(wrapped, recoveryKey)).toEqual(accountKey)
  },
  KDF_TIMEOUT_MS,
)

test(
  'says when the keys could not be kept',
  async () => {
    vi.mocked(storeWrappedKeys).mockRejectedValue(new Error('offline'))
    await chooseCode('mon code secret à moi')
    await page.getByLabelText("J'ai noté ma clé de secours dans un endroit sûr.").click()
    await page.getByRole('button', { name: 'Continuer' }).click()
    await expect
      .element(page.getByRole('alert'))
      .toHaveTextContent("Tes clés n'ont pas pu être enregistrées. Vérifie ta connexion, puis réessaie.")
    expect(goto).not.toHaveBeenCalled()
  },
  KDF_TIMEOUT_MS,
)

test('refuses a code too short or typed differently twice', async () => {
  await chooseCode('court')
  await expect.element(page.getByRole('alert')).toHaveTextContent('Ton code secret doit faire 12 caractères au moins.')
  await page.getByLabelText('Ton code secret').fill('une petite phrase')
  await page.getByLabelText('Retape-le').fill('une autre phrase')
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect.element(page.getByRole('alert')).toHaveTextContent('Les deux codes ne sont pas identiques.')
})

test(
  'opens the receipts with the right secret code',
  async () => {
    await renderWith(existing.wrapped)
    await expect.element(page.getByRole('heading', { level: 1, name: 'Entre ton code secret' })).toBeVisible()
    await page.getByLabelText('Ton code secret').fill('une petite phrase')
    await page.getByRole('button', { name: 'Ouvrir mes reçus' }).click()
    await vi.waitFor(() => expect(goto).toHaveBeenCalledWith('/'))
    expect(getAccountKey()).toEqual(existing.accountKey)
  },
  KDF_TIMEOUT_MS,
)

test(
  'refuses a wrong secret code, and offers the recovery key',
  async () => {
    await renderWith(existing.wrapped)
    await page.getByLabelText('Ton code secret').fill('une autre phrase')
    await page.getByRole('button', { name: 'Ouvrir mes reçus' }).click()
    await expect.element(page.getByRole('alert')).toHaveTextContent("Ce n'est pas le bon code secret.")
    await expect
      .element(page.getByRole('link', { name: 'Code secret oublié ?' }))
      .toHaveAttribute('href', '/compte/cle-de-secours')
  },
  KDF_TIMEOUT_MS,
)
