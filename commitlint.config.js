// Conventional Commits: `type(scope): subject`, e.g. `feat(reader): read the amount from a scanned receipt`.
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      ['app', 'auth', 'receipts', 'reader', 'tax', 'crypto', 'db', 'ui', 'e2e', 'deps', 'repo'],
    ],
  },
}
