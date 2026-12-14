// One encrypted item: stored as received, served as stored. The server cannot read it.
import { error } from '@sveltejs/kit'
import { and, eq } from 'drizzle-orm'
import { signedInUserId } from '#lib/server/auth.ts'
import { db } from '#lib/server/db/index.ts'
import { syncedItems } from '#lib/server/db/schema.ts'
import { deleteObject, getObject, putObject } from '#lib/server/storage/index.ts'
import type { RequestHandler } from './$types'

// Item ids are random (UUID) or fixed names: never anything about a donation.
const ITEM_ID = /^[\w-]{1,64}$/u

async function itemKey(request: Request, id: string) {
  const userId = await signedInUserId(request)
  if (!ITEM_ID.test(id)) error(400, 'Identifiant illisible.')
  return { userId, id, objectKey: `${userId}/${id}` }
}

async function markUpdated(userId: string, id: string, deleted: boolean) {
  const updatedAt = new Date()
  await db
    .insert(syncedItems)
    .values({ userId, id, deleted, updatedAt })
    .onConflictDoUpdate({ target: [syncedItems.userId, syncedItems.id], set: { deleted, updatedAt } })
  return Response.json({ updatedAt: updatedAt.toISOString() })
}

export const GET: RequestHandler = async ({ request, params }) => {
  const { userId, id, objectKey } = await itemKey(request, params.id)
  const [row] = await db
    .select()
    .from(syncedItems)
    .where(and(eq(syncedItems.userId, userId), eq(syncedItems.id, id), eq(syncedItems.deleted, false)))
  if (!(row as typeof row | undefined)) error(404, "Cet élément n'existe pas.")
  return new Response(await getObject(objectKey), { headers: { 'content-type': 'application/octet-stream' } })
}

export const PUT: RequestHandler = async ({ request, params }) => {
  const { userId, id, objectKey } = await itemKey(request, params.id)
  await putObject(objectKey, new Uint8Array(await request.arrayBuffer()))
  return markUpdated(userId, id, false)
}

export const DELETE: RequestHandler = async ({ request, params }) => {
  const { userId, id, objectKey } = await itemKey(request, params.id)
  await deleteObject(objectKey)
  return markUpdated(userId, id, true)
}
