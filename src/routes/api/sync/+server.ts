// The items synced by the signed-in person: ids and dates only, nothing about what they hold.
import { eq } from 'drizzle-orm'
import { signedInUserId } from '#lib/server/auth.ts'
import { db } from '#lib/server/db/index.ts'
import { syncedItems } from '#lib/server/db/schema.ts'
import type { SyncedItem } from '#lib/sync/remote.ts'
import type { RequestHandler } from './$types'

export const GET: RequestHandler = async ({ request }) => {
  const userId = await signedInUserId(request)
  const rows = await db.select().from(syncedItems).where(eq(syncedItems.userId, userId))
  return Response.json(
    rows.map(({ id, deleted, updatedAt }): SyncedItem => ({ id, deleted, updatedAt: updatedAt.toISOString() })),
  )
}
