import { defineEnvVars } from '@sveltejs/kit/env'

// Every variable the app reads, checked when it starts. Each one is also listed in .env.example.
export const variables = defineEnvVars({
  DATABASE_URL: {
    description: 'PostgreSQL connection string',
    schema: (value) => {
      // An empty URL would make the driver fall back to a default local database.
      if (!value) throw new Error('DATABASE_URL is not set')
      return value
    },
  },
})
