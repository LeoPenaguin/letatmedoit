// Sign-in only identifies a person: it never decrypts anything (see src/lib/crypto/keys.ts).
import { error } from '@sveltejs/kit'
import { getRequestEvent } from '$app/server'
import { BETTER_AUTH_SECRET, ORIGIN } from '$app/env/private'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { sveltekitCookies } from 'better-auth/svelte-kit'
import { db } from './db/index.ts'
import * as schema from './db/schema.ts'
import { sendMail } from './mail.ts'
import { deleteObjectsUnder } from './storage/index.ts'

export const auth = betterAuth({
  baseURL: ORIGIN,
  secret: BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, url }) =>
      sendMail({
        to: user.email,
        subject: 'Ton nouveau mot de passe',
        text: `Bonjour,\n\nPour choisir un nouveau mot de passe, ouvre ce lien (valable une heure) :\n${url}\n\nTu n'as rien demandé ? Ignore ce mail, ton mot de passe ne change pas.\n\nL'État me doit`,
      }),
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: ({ user, url }) =>
      sendMail({
        to: user.email,
        subject: 'Confirme ton adresse',
        text: `Bonjour,\n\nPour confirmer cette adresse, ouvre ce lien :\n${url}\n\nTu n'as rien demandé ? Ignore ce mail.\n\nL'État me doit`,
      }),
  },
  user: {
    // The current address approves first, then the new one is checked: a stolen session cannot take the account.
    changeEmail: {
      enabled: true,
      sendChangeEmailConfirmation: ({ user, newEmail, url }) =>
        sendMail({
          to: user.email,
          subject: 'Confirme le changement de ton mail',
          text: `Bonjour,\n\nTu veux utiliser ${newEmail} pour ton compte. Pour confirmer, ouvre ce lien :\n${url}\n\nOn enverra ensuite un lien à ta nouvelle adresse.\n\nTu n'as rien demandé ? Ignore ce mail : rien ne change.\n\nL'État me doit`,
        }),
    },
    deleteUser: {
      enabled: true,
      // The encrypted receipts first: the database forgets the rest in cascade, the object storage would not.
      beforeDelete: (user) => deleteObjectsUnder(`${user.id}/`),
    },
  },
  advanced: { ipAddress: { disableIpTracking: true } },
  databaseHooks: {
    // Minimization: neither the IP address nor the browser of a session is kept.
    session: {
      create: { before: (session) => Promise.resolve({ data: { ...session, ipAddress: null, userAgent: null } }) },
    },
  },
  plugins: [sveltekitCookies(getRequestEvent)], // must stay last
})

// The id of the signed-in person, or a 401 answer.
export async function signedInUserId(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) error(401, 'Connecte-toi pour continuer.')
  return session.user.id
}
