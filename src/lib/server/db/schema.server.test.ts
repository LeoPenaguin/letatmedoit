import { getTableConfig } from 'drizzle-orm/pg-core'
import { expect, test } from 'vitest'
import { account, session, user, wrappedKeys } from './schema.ts'

// Deleting an account deletes everything tied to it: nothing is left behind on the server.
test('deletes the sessions, sign-in methods and wrapped keys of a deleted person', () => {
  for (const table of [session, account, wrappedKeys]) {
    const [foreignKey] = getTableConfig(table).foreignKeys
    expect(foreignKey.reference().foreignTable).toBe(user)
    expect(foreignKey.onDelete).toBe('cascade')
  }
})
