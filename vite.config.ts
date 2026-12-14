import adapter from '@sveltejs/adapter-node'
import { sveltekit } from '@sveltejs/kit/vite'
import tailwindcss from '@tailwindcss/vite'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      compilerOptions: {
        // Runes everywhere except in libraries. Can go with Svelte 6.
        runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true),
      },
      adapter: adapter(),
      // Strict CSP: an XSS would be enough to steal the encryption keys held by the page.
      csp: {
        mode: 'auto',
        directives: {
          'default-src': ['self'],
          // wasm-unsafe-eval: compiles WebAssembly (libsodium) only; JavaScript eval stays forbidden.
          'script-src': ['self', 'wasm-unsafe-eval'],
          'style-src': ['self', 'unsafe-inline'], // Svelte transitions write inline styles
          'img-src': ['self', 'data:', 'blob:'],
          'connect-src': ['self'],
          'worker-src': ['self', 'blob:'],
          'object-src': ['none'],
          'base-uri': ['self'],
          'form-action': ['self'],
          'frame-ancestors': ['none'],
        },
      },
    }),
  ],
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['src/**/*.test.ts'],
          exclude: ['src/**/*.server.test.ts'],
          setupFiles: ['src/test/setup.ts'],
          // Real browser: real focus, pointer events, styles, IndexedDB and WebAssembly (libsodium, Tesseract.js).
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
            viewport: { width: 412, height: 915 }, // mobile first
          },
        },
      },
      {
        extends: true,
        test: {
          name: 'server',
          include: ['src/**/*.server.test.ts'],
          environment: 'node', // database: the one of .env.test
          globalSetup: ['src/test/migrateDatabase.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,svelte}'],
      exclude: [
        'src/**/*.test.ts',
        'src/test/**',
        'src/lib/components/ui/**',
        'src/app.d.ts',
        'src/service-worker/**', // runs in a worker: covered by the e2e tests
        'src/routes/**/+layout.ts', // page options only
      ],
      thresholds: { 100: true },
    },
  },
})
