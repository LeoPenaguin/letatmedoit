import { expect, test, type Page } from '@playwright/test'
import { expectNoWcagViolation } from './a11y.ts'

// Mailpit, the mail catcher of compose.yaml, keeps every mail sent by the dev server.
const MAILPIT_API = 'http://localhost:8025/api/v1'
const PASSWORD = 'un mot de passe solide'
const SECRET_CODE = 'ma phrase secrète à moi'

async function linkInLastMailTo(to: string) {
  let link = ''
  await expect(async () => {
    const search = await fetch(`${MAILPIT_API}/search?query=${encodeURIComponent(`to:${to}`)}`)
    const { messages } = (await search.json()) as { messages: { ID: string }[] }
    const message = await fetch(`${MAILPIT_API}/message/${messages[0].ID}`)
    const { Text } = (await message.json()) as { Text: string }
    link = /http:\/\/\S+/u.exec(Text)?.[0] ?? ''
    expect(link).not.toBe('')
  }).toPass()
  return link
}

// Every body sent to the server, to check that no secret leaves the browser.
function recordBodies(page: Page) {
  const bodies: string[] = []
  page.on('request', (request) => {
    bodies.push(`${request.url()} ${request.postData() ?? ''}`)
  })
  return bodies
}

test('creates an account, chooses a secret code and keeps the recovery key off the server', async ({ page }) => {
  test.slow() // Argon2id runs a few times
  const email = `${crypto.randomUUID()}@example.org`
  const bodies = recordBodies(page)

  await page.goto('/compte/creer')
  await expect(page.getByRole('heading', { level: 1, name: 'Crée ton compte' })).toBeVisible()
  await expectNoWcagViolation(page)
  await page.getByLabel('Ton mail').fill(email)
  await page.getByLabel('Ton mot de passe').fill(PASSWORD)
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('status')).toContainText(email)

  await page.goto(await linkInLastMailTo(email))
  await expect(page.getByRole('heading', { level: 1, name: 'Choisis ton code secret' })).toBeVisible()
  await expectNoWcagViolation(page)
  await page.getByLabel('Ton code secret').fill(SECRET_CODE)
  await page.getByLabel('Retape-le').fill(SECRET_CODE)
  await page.getByRole('button', { name: 'Continuer' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Ta clé de secours' })).toBeVisible()
  await expectNoWcagViolation(page)
  const recoveryKey = (await page.getByText(/^(?:[\dA-Z]{4}-){12}[\dA-Z]{4}$/u).textContent())?.trim() ?? ''
  await page.getByLabel("J'ai noté ma clé de secours dans un endroit sûr.").check()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByRole('heading', { level: 1, name: "L'État me doit" })).toBeVisible()

  // Signed in again from the start: the secret code opens the receipts, a wrong one does not.
  await page.goto('/compte/code-secret')
  await expect(page.getByRole('heading', { level: 1, name: 'Entre ton code secret' })).toBeVisible()
  await expectNoWcagViolation(page)
  await page.getByLabel('Ton code secret').fill('pas le bon code')
  await page.getByRole('button', { name: 'Ouvrir mes reçus' }).click()
  await expect(page.getByRole('alert')).toHaveText("Ce n'est pas le bon code secret.")
  await page.getByLabel('Ton code secret').fill(SECRET_CODE)
  await page.getByRole('button', { name: 'Ouvrir mes reçus' }).click()
  await expect(page.getByRole('heading', { level: 1, name: "L'État me doit" })).toBeVisible()

  const sent = bodies.join('\n')
  expect(recoveryKey).not.toBe('')
  expect(sent).not.toContain(recoveryKey.replaceAll('-', ''))
  expect(sent).not.toContain(recoveryKey)
  expect(sent).not.toContain(SECRET_CODE)
  expect(sent).not.toContain(encodeURIComponent(SECRET_CODE))
})

test('signs in only once the address is checked', async ({ page }) => {
  const email = `${crypto.randomUUID()}@example.org`
  await page.goto('/compte/creer')
  await page.getByLabel('Ton mail').fill(email)
  await page.getByLabel('Ton mot de passe').fill(PASSWORD)
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page.getByRole('status')).toContainText(email)

  await page.goto('/compte/connexion')
  await expect(page.getByRole('heading', { level: 1, name: 'Connecte-toi' })).toBeVisible()
  await expectNoWcagViolation(page)
  await page.getByLabel('Ton mail').fill(email)
  await page.getByLabel('Ton mot de passe').fill(PASSWORD)
  await page.getByRole('button', { name: 'Me connecter' }).click()
  await expect(page.getByRole('alert')).toContainText("Confirme d'abord ton adresse")
})

test('sends anyone not signed in from the secret code to the sign-in screen', async ({ page }) => {
  await page.goto('/compte/code-secret')
  await expect(page.getByRole('heading', { level: 1, name: 'Connecte-toi' })).toBeVisible()
})
