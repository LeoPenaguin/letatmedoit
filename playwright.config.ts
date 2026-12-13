// End-to-end tests against the dev server, on a port of its own so it does not clash with `pnpm dev`.
import { defineConfig, devices } from '@playwright/test'

const PORT = 5193

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  // Reduced motion: animations jump to their end state, hence deterministic.
  use: { baseURL: `http://localhost:${String(PORT)}`, trace: 'retain-on-failure', reducedMotion: 'reduce' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'mobile', use: devices['Pixel 7'] },
    // WebKit engine, as on every iPhone.
    { name: 'mobile-ios', use: devices['iPhone 17'] },
  ],
  webServer: {
    // --bypass-lock: runs next to the developer's own `pnpm dev` (Vite 8 allows one dev server per project).
    command: `pnpm exec vite dev --port ${String(PORT)} --strictPort --bypass-lock`,
    url: `http://localhost:${String(PORT)}`,
    reuseExistingServer: !process.env.CI,
    // Links in the account mails must lead to this server, not to the one of `pnpm dev`.
    env: { ORIGIN: `http://localhost:${String(PORT)}` },
  },
})
