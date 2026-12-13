// The wrapped account keys of the signed-in person: unreadable without the secret code or the recovery key.
import { error } from '@sveltejs/kit'
import { base64 } from '@scure/base'
import { eq } from 'drizzle-orm'
import type { WrappedKeysBody } from '#lib/account/keys.ts'
import { auth } from '#lib/server/auth.ts'
import { db } from '#lib/server/db/index.ts'
import { wrappedKeys } from '#lib/server/db/schema.ts'
import type { RequestHandler } from './$types'

async function signedInUserId(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) error(401, 'Connecte-toi pour continuer.')
  return session.user.id
}

export const GET: RequestHandler = async ({ request }) => {
  const userId = await signedInUserId(request)
  const rows = await db.select().from(wrappedKeys).where(eq(wrappedKeys.userId, userId))
  const row = rows.at(0)
  if (!row) error(404, "Tu n'as pas encore choisi de code secret.")
  return Response.json({
    kdfVersion: 1,
    salt: base64.encode(row.salt),
    bySecretCode: base64.encode(row.bySecretCode),
    byRecoveryKey: base64.encode(row.byRecoveryKey),
  } satisfies WrappedKeysBody)
}

// Sizes of version 1 (src/lib/crypto): a 16-byte salt, and a 32-byte key sealed with 1 + 24 + 16 bytes around it.
const SALT_BYTES = 16
const WRAPPED_KEY_BYTES = 73

// Decodes a body sent by the browser, or undefined when it is not wrapped keys of version 1.
function parseBody(body: unknown) {
  if (typeof body !== 'object' || body === null) return undefined
  const fields = body as Record<string, unknown>
  if (fields.kdfVersion !== 1) return undefined
  try {
    // A field that is not a string makes base64.decode throw too.
    const [salt, bySecretCode, byRecoveryKey] = [fields.salt, fields.bySecretCode, fields.byRecoveryKey].map((value) =>
      base64.decode(value as string),
    )
    const sizes = [salt.length, bySecretCode.length, byRecoveryKey.length]
    if (sizes.join() !== [SALT_BYTES, WRAPPED_KEY_BYTES, WRAPPED_KEY_BYTES].join()) return undefined
    return { kdfVersion: 1, salt, bySecretCode, byRecoveryKey }
  } catch {
    return undefined
  }
}

// Stores the wrapped keys: first time, or a new secret code after a forgotten one.
export const PUT: RequestHandler = async ({ request }) => {
  const userId = await signedInUserId(request)
  const keys = parseBody(await request.json().catch(() => undefined))
  if (!keys) error(400, 'Clés illisibles.')
  await db
    .insert(wrappedKeys)
    .values({ userId, ...keys })
    .onConflictDoUpdate({ target: wrappedKeys.userId, set: keys })
  return new Response(null, { status: 204 })
}
