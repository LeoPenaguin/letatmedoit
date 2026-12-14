// Signed-in people for the server tests: the account mails are caught instead of sent.
import { expect, vi } from 'vitest'
import type { Mail } from '#lib/server/mail.ts'

export const sentMails: Mail[] = []

vi.mock('#lib/server/mail.ts', () => ({
  sendMail: (mail: Mail) => {
    sentMails.push(mail)
    return Promise.resolve()
  },
}))

const { auth } = await import('#lib/server/auth.ts')

export const ORIGIN_HEADERS = { origin: 'http://localhost:5193', 'content-type': 'application/json' }

export const linkIn = (mail: Mail | undefined) => /https?:\/\/\S+/u.exec(mail?.text ?? '')?.[0] ?? ''

// Signs up, opens the link of the verification mail and returns the session cookie.
export async function signedIn(email = `${crypto.randomUUID()}@example.org`) {
  await auth.api.signUpEmail({ body: { email, password: 'un mot de passe solide', name: '' } })
  const verification = await auth.handler(new Request(linkIn(sentMails.findLast((mail) => mail.to === email))))
  const cookie = verification.headers.getSetCookie().find((value) => value.startsWith('better-auth.session_token='))
  expect(cookie).toBeDefined()
  return { email, cookie: cookie?.split(';')[0] ?? '' }
}
