import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test } from 'vitest'
import TextField from './TextField.svelte'

test('reads its hint with the field', async () => {
  await render(TextField, {
    props: { id: 'code', label: 'Ton code secret', type: 'password', hint: '12 caractères au moins.' },
  })
  const field = page.getByLabelText('Ton code secret')
  await expect.element(field).toHaveAttribute('type', 'password')
  await expect.element(field).toHaveAccessibleDescription('12 caractères au moins.')
  await expect.element(field).toBeRequired()
})

test('is a plain text field without hint', async () => {
  await render(TextField, { props: { id: 'name', label: 'Ton nom' } })
  await expect.element(page.getByLabelText('Ton nom')).toHaveAttribute('type', 'text')
  await expect.element(page.getByLabelText('Ton nom')).not.toHaveAttribute('aria-describedby')
})
