// Vitest global setup of the server tests: brings the test database to the latest migration before they run.
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

export default async function migrateDatabase() {
  // Runs before Vite's env handling: reads the test database from .env.test directly.
  process.loadEnvFile('.env.test')
  const client = postgres(process.env.DATABASE_URL ?? '', { max: 1, onnotice: () => undefined })
  try {
    await migrate(drizzle(client), { migrationsFolder: 'drizzle' })
  } finally {
    await client.end()
  }
}
