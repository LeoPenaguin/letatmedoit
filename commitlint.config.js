// Conventional Commits: `type(scope): subject`, e.g. `feat(core): read the ticked box of a receipt`.
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [2, 'always', ['client', 'site', 'core', 'ui', 'tauri', 'repo', 'deps']],
  },
}
