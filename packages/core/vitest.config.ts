import { defineConfig } from 'vitest/config'

// Pure logic: Node only, no browser. A mistake here costs money or receipts, so every line is covered.
export default defineConfig({
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts'],
      thresholds: { 100: true },
    },
  },
})
