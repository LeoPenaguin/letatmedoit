#!/bin/sh
# Refuses text signed by an AI tool: a co-author trailer naming one, a « Generated with » line, a session trailer or a
# link to a conversation, or a claude/ branch. Reads the files given, or stdin. Human co-authors, Dependabot and the name CLAUDE.md pass.
# Used by the commit-msg hook and by the CI, on commit messages and on pull request titles and bodies.
set -eu
pattern='co-authored-by:.*(claude|anthropic|copilot|chatgpt|openai|gemini|cursor|codex|devin|aider)|generated (with|by) .*(claude|copilot|chatgpt|gemini|cursor|codex|ai\b)|claude-session|claude\.ai/(chat|code|share)|chatgpt\.com/|chat\.openai\.com/|^claude/|🤖'
if grep -Einq "$pattern" "$@"; then
  echo 'AI signature found: remove the line below (see CONTRIBUTING.md).' >&2
  grep -Ein "$pattern" "$@" >&2
  exit 1
fi
