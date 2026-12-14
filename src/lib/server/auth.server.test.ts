import { eq } from 'drizzle-orm'
import { expect, test } from 'vitest'
import { linkIn, ORIGIN_HEADERS, sentMails, signedIn } from '#test/auth.ts'
import { auth } from './auth.ts'
import { db } from './db/index.ts'
import { account, session, user } from './db/schema.ts'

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
