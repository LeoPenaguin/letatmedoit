import { sql } from 'drizzle-orm'
import { expect, test } from 'vitest'
import { db } from './index.ts'

test('runs a query on the test database', async () => {
  const rows = await db.execute<{ database: string }>(sql`select current_database() as database`)
  expect(rows[0].database).toBe('letatmedoit_test')
})
