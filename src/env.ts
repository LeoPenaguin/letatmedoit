import { defineEnvVars } from '@sveltejs/kit/env'

// Every variable the app reads, checked when it starts. Each one is also listed in .env.example.
function requireValue(name: string) {
  return (value: string | undefined) => {
    if (!value) throw new Error(`${name} is not set`)
    return value
  }
}

export const variables = defineEnvVars({
  DATABASE_URL: {
    description: 'PostgreSQL connection string',
    schema: (value) => {
      // An empty URL would make the driver fall back to a default local database.
      if (!value) throw new Error('DATABASE_URL is not set')
      return value
    },
  },
  ORIGIN: {
    description:
      'Public URL of the app, without trailing slash: links in mails, and the only origin allowed to sign in',
    schema: (value) => {
      if (!value || !URL.canParse(value)) throw new Error('ORIGIN must be the public URL of the app')
      return value
    },
  },
  BETTER_AUTH_SECRET: {
    description: 'Secret signing the session cookies: 32 random characters at least (openssl rand -base64 32)',
    schema: (value) => {
      if (!value || value.length < 32) throw new Error('BETTER_AUTH_SECRET must hold 32 characters at least')
      return value
    },
  },
  SMTP_URL: {
    description: 'SMTP server sending the mails: Mailpit locally, Brevo in production',
    schema: (value) => {
      if (!value?.startsWith('smtp')) throw new Error('SMTP_URL must be an smtp:// or smtps:// URL')
      return value
    },
  },
  MAIL_FROM: {
    description: 'Sender of the mails, e.g. "L\'État me doit <bonjour@example.org>"',
    schema: (value) => {
      if (!value?.includes('@')) throw new Error('MAIL_FROM must hold an address')
      return value
    },
  },
  S3_ENDPOINT: {
    description: 'S3-compatible object storage holding the encrypted receipts: Garage locally, OVH in production',
    schema: (value) => {
      if (!value || !URL.canParse(value)) throw new Error('S3_ENDPOINT must be a URL')
      return value
    },
  },
  S3_REGION: { description: 'Region of the object storage', schema: requireValue('S3_REGION') },
  S3_BUCKET: { description: 'Bucket of the encrypted receipts', schema: requireValue('S3_BUCKET') },
  S3_ACCESS_KEY_ID: { description: 'Access key of the object storage', schema: requireValue('S3_ACCESS_KEY_ID') },
  S3_SECRET_ACCESS_KEY: {
    description: 'Secret key of the object storage',
    schema: requireValue('S3_SECRET_ACCESS_KEY'),
  },
  GOOGLE_CLIENT_ID: { description: 'OAuth client of the Google sign-in', schema: requireValue('GOOGLE_CLIENT_ID') },
  GOOGLE_CLIENT_SECRET: { description: 'Secret of that OAuth client', schema: requireValue('GOOGLE_CLIENT_SECRET') },
})
