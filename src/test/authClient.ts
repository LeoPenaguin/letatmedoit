// A browser double of the sign-in client: each test says what the server answers.
import { vi } from 'vitest'

export const authClientMock = {
  signUp: { email: vi.fn() },
  signIn: { email: vi.fn() },
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}

export const succeeds = () => Promise.resolve({ data: {}, error: null })
export const fails = (status: number) => Promise.resolve({ data: null, error: { status } })
