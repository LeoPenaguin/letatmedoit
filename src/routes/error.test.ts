import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import ErrorPage from './+error.svelte'

const state = vi.hoisted(() => ({
  status: 404,
  error: { message: 'Rien à déclarer pour cette année.' } as App.Error | null,
}))
vi.mock('$app/state', () => ({ page: state }))

test('says a page does not exist, with a title of its own and a way home', async () => {
  await render(ErrorPage)
  await expect.element(page.getByRole('heading', { level: 1, name: 'Rien ici' })).toBeVisible()
  await expect.element(page.getByText('Rien à déclarer pour cette année.')).toBeVisible()
  await expect.element(page.getByRole('link', { name: "Revenir à l'accueil" })).toHaveAttribute('href', '/')
  expect(document.title).toBe("Page introuvable · L'État me doit")
})

test('says something failed when the error is not a missing page', async () => {
  state.status = 500
  state.error = null
  await render(ErrorPage)
  await expect.element(page.getByRole('heading', { level: 1, name: "Ça n'a pas marché" })).toBeVisible()
  expect(document.title).toBe("Ça n'a pas marché · L'État me doit")
})
