// Tables of Better Auth (its core schema) and the wrapped account keys. Nothing here can reveal a donation: no receipt
// data is stored in clear, ever.
import { boolean, customType, integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'

const bytes = customType<{ data: Uint8Array; driverData: Buffer }>({
  dataType: () => 'bytea',
  toDriver: (value) => Buffer.from(value),
  fromDriver: (value) => new Uint8Array(value),
})

const createdAt = () => timestamp('created_at').notNull().defaultNow()
const updatedAt = () =>
  timestamp('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(), // required by Better Auth, always empty: the app does not need it
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

const userId = () =>
  text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' })

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  ipAddress: text('ip_address'), // always null: see src/lib/server/auth.ts
  userAgent: text('user_agent'), // always null too
  userId: userId(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: userId(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'), // hashed by Better Auth (scrypt)
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

// The account key wrapped by the secret code and by the recovery key (src/lib/crypto/keys.ts): unreadable without
// one of them, which never reach the server.
export const wrappedKeys = pgTable('wrapped_keys', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  kdfVersion: integer('kdf_version').notNull(),
  salt: bytes('salt').notNull(),
  bySecretCode: bytes('by_secret_code').notNull(),
  byRecoveryKey: bytes('by_recovery_key').notNull(),
  updatedAt: updatedAt(),
})

// What each person has synced: random ids only. The encrypted content lives in the object storage, under
// `<userId>/<id>`. A deleted item stays as a tombstone so that the other devices delete it too.
export const syncedItems = pgTable(
  'synced_items',
  {
    userId: userId(),
    id: text('id').notNull(),
    deleted: boolean('deleted').notNull().default(false),
    updatedAt: timestamp('updated_at', { precision: 3 }).notNull(), // server time: devices compare with it
  },
  (table) => [primaryKey({ columns: [table.userId, table.id] })],
)
