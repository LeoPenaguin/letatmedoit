import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { afterEach, expect, test, vi } from 'vitest'
import RecoveryKeyNotice from './RecoveryKeyNotice.svelte'

const recoveryKey = 'QVWV-K0SG-XHMF-GNGN-PEEW-A9V0-AQMM-2FQZ-VAZ4-7TQR-Z84K-B3ZN-7XZ0'

afterEach(() => {
  vi.restoreAllMocks()
})

test('shows the recovery key, and goes on only once it is noted', async () => {
  const onconfirm = vi.fn()
  await render(RecoveryKeyNotice, { props: { recoveryKey, error: '', onconfirm } })
  await expect.element(page.getByText(recoveryKey)).toBeVisible()
  const next = page.getByRole('button', { name: 'Continuer' })
  await expect.element(next).toBeDisabled()
  await page.getByLabelText("J'ai noté ma clé de secours dans un endroit sûr.").click()
  await next.click()
  expect(onconfirm).toHaveBeenCalledOnce()
})

test('prints the recovery key', async () => {
  const print = vi.spyOn(window, 'print').mockReturnValue()
  await render(RecoveryKeyNotice, { props: { recoveryKey, error: '', onconfirm: vi.fn() } })
  await page.getByRole('button', { name: 'Imprimer' }).click()
  expect(print).toHaveBeenCalledOnce()
})

test('shows why the keys could not be kept', async () => {
  await render(RecoveryKeyNotice, {
    props: { recoveryKey, error: 'Tes clés n’ont pas pu être enregistrées.', onconfirm: vi.fn() },
  })
  await expect.element(page.getByRole('alert')).toHaveTextContent('Tes clés n’ont pas pu être enregistrées.')
})
