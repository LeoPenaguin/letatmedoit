import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test } from 'vitest'
import Page from './+page.svelte'

test('shows the app name as the main heading', async () => {
  await render(Page)
  await expect.element(page.getByRole('heading', { level: 1, name: "L'État me doit" })).toBeVisible()
})
