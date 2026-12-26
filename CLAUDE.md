# CLAUDE.md

Mode d'emploi pour les assistants de code. Les règles du projet sont dans [CONTRIBUTING.md](CONTRIBUTING.md), l'architecture dans [docs/architecture.md](docs/architecture.md) : lis-les avant toute tâche.

- **Aucune signature d'IA**, nulle part : pas de `Co-Authored-By`, de « Generated with », de `Claude-Session`, de lien vers une conversation ni de branche `claude/…`, dans les commits, PR, issues, commentaires, versions et docs. Après chaque commit, relis `git log -1 --format=%B`.
- **Règles fiscales** : ne jamais deviner une règle. Suivre la partie « Fiscalité » de `CONTRIBUTING.md` et signaler tout doute.
- **Tests** : pendant une tâche, seulement ceux des fichiers touchés. Un seul test de bout en bout, court : il ouvre chaque écran de l'appli (`apps/client/e2e/`).
- **Jamais** de `git push --tags` ni `--all` vers `origin`, ni de `--no-verify`.
