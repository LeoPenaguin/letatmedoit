import { expect, test } from 'vitest'
import { variables } from './env.ts'

const validate = (value: string | undefined) => variables.DATABASE_URL.schema['~standard'].validate(value)

test('accepts a database URL', () => {
  expect(validate('postgres://localhost/app')).toEqual({ value: 'postgres://localhost/app' })
})

test('refuses a missing or empty database URL', () => {
  expect(validate('')).toMatchObject({ issues: [{ message: 'DATABASE_URL is not set' }] })
  expect(validate(undefined)).toMatchObject({ issues: [{ message: 'DATABASE_URL is not set' }] })
})

const check = (name: keyof typeof variables, value: string | undefined) =>
  variables[name].schema['~standard'].validate(value)

test('accepts the public URL of the app, and refuses anything else', () => {
  expect(check('ORIGIN', 'https://letatmedoit.fr')).toEqual({ value: 'https://letatmedoit.fr' })
  expect(check('ORIGIN', 'letatmedoit.fr')).toMatchObject({
    issues: [{ message: 'ORIGIN must be the public URL of the app' }],
  })
  expect(check('ORIGIN', undefined)).toMatchObject({ issues: [{}] })
})

test('refuses a session secret shorter than 32 characters', () => {
  expect(check('BETTER_AUTH_SECRET', 'x'.repeat(32))).toEqual({ value: 'x'.repeat(32) })
  expect(check('BETTER_AUTH_SECRET', 'too short')).toMatchObject({
    issues: [{ message: 'BETTER_AUTH_SECRET must hold 32 characters at least' }],
  })
  expect(check('BETTER_AUTH_SECRET', undefined)).toMatchObject({ issues: [{}] })
})

test('wants an SMTP URL and a sender address for the mails', () => {
  expect(check('SMTP_URL', 'smtps://login:key@smtp-relay.brevo.com:465')).toEqual({
    value: 'smtps://login:key@smtp-relay.brevo.com:465',
  })
  expect(check('SMTP_URL', 'https://example.org')).toMatchObject({
    issues: [{ message: 'SMTP_URL must be an smtp:// or smtps:// URL' }],
  })
  expect(check('SMTP_URL', undefined)).toMatchObject({ issues: [{}] })
  expect(check('MAIL_FROM', 'Moi <moi@example.org>')).toEqual({ value: 'Moi <moi@example.org>' })
  expect(check('MAIL_FROM', 'personne')).toMatchObject({ issues: [{ message: 'MAIL_FROM must hold an address' }] })
  expect(check('MAIL_FROM', undefined)).toMatchObject({ issues: [{}] })
})

test('wants the address, region, bucket and keys of the object storage', () => {
  expect(check('S3_ENDPOINT', 'http://localhost:3900')).toEqual({ value: 'http://localhost:3900' })
  expect(check('S3_ENDPOINT', 'garage')).toMatchObject({ issues: [{ message: 'S3_ENDPOINT must be a URL' }] })
  expect(check('S3_ENDPOINT', undefined)).toMatchObject({ issues: [{}] })
  expect(check('S3_BUCKET', 'receipts')).toEqual({ value: 'receipts' })
  expect(check('S3_BUCKET', '')).toMatchObject({ issues: [{ message: 'S3_BUCKET is not set' }] })
})

test('wants the OAuth client of the Google sign-in', () => {
  expect(check('GOOGLE_CLIENT_ID', 'id')).toEqual({ value: 'id' })
  expect(check('GOOGLE_CLIENT_SECRET', '')).toMatchObject({ issues: [{ message: 'GOOGLE_CLIENT_SECRET is not set' }] })
})
