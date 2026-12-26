import { defineConfig } from '@playwright/test'

const PORT = 4178

// The built screens, served by Vite, without Tauri: everything lives in memory.
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    // The CI machines come with Chrome: nothing to download there.
    ...(process.env.CI ? { channel: 'chrome' } : {}),
  },
  webServer: {
    command: `pnpm build && pnpm exec vite preview --port ${String(PORT)} --strictPort`,
    port: PORT,
  },
})
