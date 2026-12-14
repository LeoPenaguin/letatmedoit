import { eq } from 'drizzle-orm'
import { expect, test } from 'vitest'
import { linkIn, ORIGIN_HEADERS, sentMails, signedIn } from '#test/auth.ts'
import { auth } from './auth.ts'
import { db } from './db/index.ts'
import { account, session, syncedItems, user } from './db/schema.ts'
import { getObject, putObject } from './storage/index.ts'

test('sends a mail to check the address, whose link signs in', async () => {
  const { email, cookie } = await signedIn()
  const mail = sentMails.find((sent) => sent.to === email)
  expect(mail?.subject).toBe('Confirme ton adresse')
  expect(linkIn(mail)).toMatch(/^http:\/\/localhost:5193\/api\/auth\/verify-email\?token=/u)
  const current = await auth.api.getSession({ headers: new Headers({ cookie }) })
  expect(current?.user).toMatchObject({ email, emailVerified: true, name: '' })
})

test('refuses to sign in before the address is checked', async () => {
  const email = `${crypto.randomUUID()}@example.org`
  await auth.api.signUpEmail({ body: { email, password: 'un mot de passe solide', name: '' } })
  await expect(auth.api.signInEmail({ body: { email, password: 'un mot de passe solide' } })).rejects.toMatchObject({
    status: 'FORBIDDEN',
  })
})

test('keeps neither the IP address nor the browser of a session, and only a hash of the password', async () => {
  const { email } = await signedIn()
  const [{ id }] = await db.select({ id: user.id }).from(user).where(eq(user.email, email))
  const [kept] = await db.select().from(session).where(eq(session.userId, id))
  expect(kept).toMatchObject({ ipAddress: null, userAgent: null })
  const [credentials] = await db.select().from(account).where(eq(account.userId, id))
  expect(credentials.password).not.toContain('un mot de passe solide')
})

test('sends a link to choose a new password', async () => {
  const { email } = await signedIn()
  const response = await auth.handler(
    new Request('http://localhost:5193/api/auth/request-password-reset', {
      method: 'POST',
      headers: ORIGIN_HEADERS,
      body: JSON.stringify({ email, redirectTo: '/compte/nouveau-mot-de-passe' }),
    }),
  )
  expect(response.status).toBe(200)
  const mail = sentMails.findLast((sent) => sent.to === email)
  expect(mail?.subject).toBe('Ton nouveau mot de passe')
  expect(linkIn(mail)).toMatch(/^http:\/\/localhost:5193\/api\/auth\/reset-password\/\w+\?callbackURL=/u)
})

test('deletes the account with its password, its encrypted receipts with it', async () => {
  const { email, cookie } = await signedIn()
  const [{ id }] = await db.select({ id: user.id }).from(user).where(eq(user.email, email))
  await putObject(`${id}/receipt`, new Uint8Array([1]))
  await db.insert(syncedItems).values({ userId: id, id: 'receipt', updatedAt: new Date() })
  // Through the handler, as the browser does: the direct API would set cookies outside of a request.
  const deleteUser = (password: string) =>
    auth.handler(
      new Request('http://localhost:5193/api/auth/delete-user', {
        method: 'POST',
        headers: { ...ORIGIN_HEADERS, cookie },
        body: JSON.stringify({ password }),
      }),
    )

  const refused = await deleteUser('pas le bon')
  expect(await refused.json()).toMatchObject({ code: 'INVALID_PASSWORD' })
  expect(await getObject(`${id}/receipt`)).toEqual(new Uint8Array([1]))

  expect((await deleteUser('un mot de passe solide')).status).toBe(200)
  expect(await db.select().from(user).where(eq(user.id, id))).toEqual([])
  expect(await db.select().from(syncedItems).where(eq(syncedItems.userId, id))).toEqual([])
  await expect(getObject(`${id}/receipt`)).rejects.toThrow()
})

test('changes the mail once the current address approved and the new one is checked', async () => {
  const { email, cookie } = await signedIn()
  const newEmail = `${crypto.randomUUID()}@example.org`
  const response = await auth.handler(
    new Request('http://localhost:5193/api/auth/change-email', {
      method: 'POST',
      headers: { ...ORIGIN_HEADERS, cookie },
      body: JSON.stringify({ newEmail, callbackURL: '/' }),
    }),
  )
  expect(response.status).toBe(200)

  const approval = sentMails.findLast((mail) => mail.to === email)
  expect(approval?.subject).toBe('Confirme le changement de ton mail')
  expect(approval?.text).toContain(newEmail)
  await auth.handler(new Request(linkIn(approval), { headers: { cookie } }))

  const check = sentMails.findLast((mail) => mail.to === newEmail)
  expect(check?.subject).toBe('Confirme ton adresse')
  await auth.handler(new Request(linkIn(check), { headers: { cookie } }))
  expect(await db.select({ email: user.email }).from(user).where(eq(user.email, newEmail))).toHaveLength(1)
})
