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
