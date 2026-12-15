# Démarrage du projet

Ce que Claude Code met en place **avant toute fonctionnalité**, dans cet ordre. Chaque étape se termine par une vérification qui passe. Le dépôt voisin `../Volt` sert de modèle (même stack, même outillage) ; `../pixelnul` en est l'origine et montre un serveur dans la CI. Adapter, ne pas copier aveuglément : Volt est un site statique avec Capacitor, ici il y a un serveur Node, une base et pas d'app native.

Les versions des outils ne sont pas figées ici : prendre les dernières versions stables au moment de l'installation. Node 26 et pnpm, comme Volt.

**Exclus volontairement** : `eslint-plugin-sonarjs` et `knip` (présents dans Pixel Nul). Ne pas les remplacer par un autre outil sans le proposer d'abord.

## 1. Dépôt et bases

- Dépôt Git déjà initialisé, branche `main`.
- `.gitignore` : celui de Volt, sans `ios`/`android`, plus les volumes Docker locaux s'il y en a. Garder `!.env.example`.
- `.editorconfig` : copie de `../Volt/.editorconfig`.
- `README.md` court (quoi, comment lancer, lien vers `docs/`), `LICENSE` (**AGPL-3.0**, texte officiel complet), `SECURITY.md` (signalement privé via GitHub, au tutoiement), `TODO.md` (points à surveiller, limites connues), `version.txt` (`0.0.0`).
- `docs/README.md` : sommaire numéroté des docs (fait).

**Vérification :** `git status` ne montre que les fichiers voulus, rien d'ignoré par erreur.

## 2. Application

- SvelteKit + Svelte 5 + TypeScript strict, pnpm, **`@sveltejs/adapter-node`**. Runes forcées hors `node_modules` (option `runes` de `vite.config.ts`, comme Volt).
- `pnpm-workspace.yaml` : `engineStrict`, et `allowBuilds` limité aux paquets qui en ont besoin.
- Tailwind CSS v4 via `@tailwindcss/vite`.
- shadcn-svelte initialisé (`components.json`, modèle `../Volt/components.json`), composants dans `src/lib/components/ui/`.
- Alias `#lib` (`package.json#imports`), comme Volt.
- **Sécurité dès le départ** : CSP stricte par `kit.csp` (mode `auto`, `wasm-unsafe-eval` seulement quand libsodium ou Tesseract.js l'exigent), et `hooks.server.ts` qui ajoute `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `Permissions-Policy` restrictive, `frame-ancestors 'none'`.
- `<html lang="fr">`, une page d'accueil minimale qui affiche « L'État me doit ».

**Vérification :** `pnpm dev` affiche la page ; `pnpm build && node build` la sert, avec les en-têtes de sécurité (`curl -I`).

## 3. Qualité du code

Modèle : `../Volt/eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `.markdownlint-cli2.jsonc`.

- **Prettier** : sans point-virgule, guillemets simples, largeur 120, `prettier-plugin-svelte`. Ignorés : comme Volt (sans `ios`/`android`), plus `drizzle/`.
- **ESLint strict** : `strictTypeChecked` + `stylisticTypeChecked`, `eslint-plugin-svelte` recommandé, `eslint-plugin-better-tailwindcss` (classes canoniques, pas de conflit), `eslint-config-prettier`. Mêmes règles de cohérence, de taille et de nommage que Volt, avec :
  - `id-length` : exceptions `x`, `y`, `i`, `_` (plus de `dx`, `dy`, `ctx`, propres au canvas de Volt) ;
  - `id-denylist` : la liste de Volt sans ses mots de domaine (`sc`, `blk`, `nt`), plus les abréviations à éviter ici (`rcpt`, `rec`, `don`, `yr`, `ty`, `bx`, `clm`, `amt`, `qty`, `pwd`, `pw`, `pass`, `iv`), avec le commentaire qui nomme `receipt`, `donation`, `taxYear`, `box`, `claim` ;
  - ignorés : `build`, `.svelte-kit`, `.vitest`, `coverage`, `playwright-report`, `test-results`, `drizzle/`, `src/lib/components/ui/**` ;
  - exemptions des tests comme Volt (`**/*.test.ts`, `e2e/**`, `src/test/**`).
- **svelte-check** en `--fail-on-warnings` (`pnpm check`).
- **markdownlint-cli2** sur tous les `*.md` (lignes non coupées, `CHANGELOG.md` ignoré).
- Scripts `lint` (prettier --check, eslint, markdownlint) et `format` (corrections auto), comme Volt.

**Vérification :** `pnpm lint` et `pnpm check` passent sur le projet minimal.

## 4. Base de données

- `compose.yaml` : Postgres (dernière majeure stable), port local, volume nommé. Puis Mailpit (mails) et Garage (stockage objet S3, démarré avec son compartiment et sa clé par `--single-node --default-bucket`).
- `.env.example` : `DATABASE_URL` et chaque variable ajoutée ensuite, une ligne de commentaire chacune (à quoi elle sert, où l'obtenir).
- Drizzle ORM + `drizzle-kit` : `drizzle.config.ts`, schéma dans `src/lib/server/db/schema.ts`, client dans `src/lib/server/db/index.ts`, migrations générées dans `drizzle/`. Scripts `db:generate` et `db:migrate`.
- Pas de table métier inventée à ce stade : la première migration viendra du schéma de Better Auth.

**Vérification :** `docker compose up -d` crée les bases `letatmedoit` et `letatmedoit_test` ; un test `*.server.test.ts` se connecte et exécute `select 1`. `pnpm db:migrate` attend la première migration (celle de Better Auth) : sans dossier `drizzle/`, il échoue sans message.

## 5. Tests

Modèle : `../Volt/vite.config.ts` (bloc `test`) et `../Volt/playwright.config.ts`.

- **Vitest**, deux projets (`test.projects`) :
  - `browser` : Chromium headless via `@vitest/browser-playwright`, `vitest-browser-svelte`, `src/test/setup.ts`, fenêtre mobile 412 × 915 ; inclut `src/**/*.test.ts` sauf `*.server.test.ts` ;
  - `server` : environnement Node ; inclut `src/**/*.server.test.ts`. Vrai Postgres : celui de `compose.yaml` en local, le service de la CI sinon, sur une base de test dédiée.
- **Couverture v8 à 100 %**, fusionnée sur les deux projets. Exclus : tests, `src/test/**`, `src/lib/components/ui/**`, `src/app.d.ts`, fichiers d'options de page seules. `drizzle/` est hors de `src/`, donc hors couverture.
- **Playwright** : projets `desktop` (Desktop Chrome), `mobile` (Pixel 7), `mobile-ios` (iPhone, WebKit) ; `reducedMotion: 'reduce'`, `forbidOnly` en CI, traces conservées en cas d'échec, serveur de dev sur un port dédié avec `--bypass-lock`.
- **axe-core** (`@axe-core/playwright`), WCAG 2.2 AA.
- Un premier test unitaire (page minimale), le test `select 1` de l'étape 4, un premier test e2e avec axe.

**Vérification :** `pnpm test` (100 %) et `pnpm test:e2e` passent.

## 6. Git hooks et commits

Modèle : `../Volt/.husky/` et `../Volt/commitlint.config.js`.

- **Husky**, installé par `pnpm install` (script `prepare`).
- **pre-commit** : `pnpm lint && pnpm check`.
- **commit-msg** : commitlint, `@commitlint/config-conventional`, scopes `app`, `auth`, `receipts`, `reader`, `tax`, `crypto`, `db`, `ui`, `e2e`, `deps`, `repo`.
- **pre-push** : nom de branche `<type>/<kebab-case>` (sauf `main`). Les tests unitaires et e2e sont la responsabilité de la CI (job `web`, obligatoire pour fusionner dans `main`).

**Vérification :** un commit au message invalide est refusé ; un push depuis une branche mal nommée est refusé.

## 7. GitHub

Modèle : `../Volt/.github/`, et le service Redis de `../pixelnul/.github/workflows/ci.yml` pour la base en CI.

- **CI** (`ci.yml`) : mêmes vérifications que les hooks (install figé, lint, check, test, e2e ; les tests serveur et le serveur des e2e jouent eux-mêmes les migrations), avec un **service Postgres**. Les PR qui ne touchent que du Markdown sautent les vérifications de code (filtre de chemins), Markdown toujours linté.
- **release-please** : comme Volt (`release-please-config.json`, `.release-please-manifest.json`, jeton `RELEASE_PLEASE_TOKEN`). Dépôt réglé en fusion squash seule, titre de PR comme message, branches supprimées après fusion.
- **Dependabot** hebdomadaire, groupé : npm (minor + patch), GitHub Actions, et Docker (image de base du `Dockerfile`), préfixe `chore` avec scope.
- **Modèle de PR** : Pourquoi / Ce qui change / Hors de cette PR / Vérifications, avec une case « aucune donnée de reçu stockée en clair ni dans les journaux ».
- **Modèles d'issues** en français et au tutoiement : Bug, Idée, et **Reçu mal lu** (organisme, format, champ faux ; avec l'avertissement de ne jamais joindre un vrai reçu non anonymisé) ; issues vides désactivées ; lien vers le signalement de faille privé.
- **`FUNDING.yml`** quand le lien de dons existera.
- Protection de `main` par un ruleset GitHub : ni suppression ni force-push, PR fusionnées en squash obligatoires, job CI vert. Signalement privé de faille activé.

**Vérification :** la CI passe sur une première PR.

## 8. Éditeur

Modèle : `../Volt/.vscode/`.

- `.vscode/settings.json` : suggestions de classes Tailwind canoniques (sans les couleurs Peacock de Volt).
- `.vscode/extensions.json` : Svelte, ESLint, Prettier, Tailwind CSS IntelliSense.

## 9. PWA

Après que le web tourne, pas avant.

- Manifeste (`static/manifest.webmanifest`) : nom, icônes (provisoires), `display: standalone`, couleurs du thème.
- Service worker natif de SvelteKit (`src/service-worker/index.ts`, avec son `tsconfig.json` qui étend `$app/tsconfig/service-worker`) : code et fichiers statiques en cache d'abord, pages par le réseau avec la dernière copie en secours. **Jamais** de cache des réponses d'API ni des fichiers de reçus.
- `viewport-fit=cover` et zones sûres.

**Vérification :** Chrome propose l'installation ; l'appli installée s'ouvre hors ligne ; un test e2e vérifie l'enregistrement du service worker.

## 10. Production (prévue, pas déployée)

- `Dockerfile` multi-étapes : build avec pnpm, image finale Node minimale, utilisateur non root, `node build`.
- Migrations jouées au démarrage du conteneur ou par une commande dédiée, documenté dans le README.
- `.env.example` complet : chaque variable de production y figure, commentée.

**Vérification :** `docker build` passe ; le conteneur, branché sur le Postgres de `compose.yaml`, sert la page d'accueil.

## 11. Ensuite seulement

Dans cet ordre, chacun dans sa branche :

1. `tax/` : règles des `taxYear` encore réclamables et calcul pur, sources citées, cas réels.
2. `reader/` : extraction texte (pdf.js, Tesseract.js français, modèle servi en fichier statique) puis champs d'un reçu, avec le jeu de reçus d'exemple.
3. Mode sans compte de bout en bout (dépôt, lecture, résultat), stockage local.
4. `crypto/` : code secret, dérivation Argon2id, chiffrement, clé de secours, format versionné. Testé avant toute donnée réelle. Fait : une clé de compte aléatoire chiffre les données (`crypto_secretbox`) ; le serveur ne la reçoit qu'enveloppée deux fois, par le code secret (Argon2id, 3 passes, 64 Mio) et par la clé de secours (32 octets en 13 groupes de 4 caractères Base32 Crockford). Un échantillon chiffré en version 1 doit s'ouvrir pour toujours (`keys.test.ts`).
5. Better Auth (mail + mot de passe, Google), puis stockage objet compatible S3 et synchro chiffrée. Décidé : Garage comme stockage S3 en local (`compose.yaml`), Brevo pour les mails en production (SMTP standard), Mailpit pour capter les mails en local. Fait : mail et mot de passe (vérification d'adresse, mot de passe oublié), écrans du code secret et de la clé de secours, table `wrapped_keys` ; ni adresse IP ni navigateur gardés pour les sessions. Les tests serveur migrent eux-mêmes la base de test (`src/test/migrateDatabase.ts`). Fait ensuite : synchro chiffrée. Un objet S3 par reçu (et un pour les années déclarées), scellé avec la clé de compte et nommé par un identifiant aléatoire ; la table `synced_items` ne garde que la personne, l'identifiant, la date et un drapeau de suppression. La clé de compte ne vit qu'en mémoire : le code secret est redemandé à chaque ouverture. La copie la plus récente gagne. Fait ensuite : suppression du compte avec le mot de passe (`/compte/supprimer`) ; les objets S3 de la personne sont effacés juste avant, la base oublie le reste en cascade, les reçus restent sur ses appareils. Fait ensuite : écran `/compte` (changer de mail, de mot de passe, supprimer le compte) ; un changement de mail se confirme d'abord depuis l'adresse actuelle, puis sur la nouvelle ; un changement de mot de passe déconnecte les autres appareils. Fait ensuite : connexion Google. On ne garde que l'identifiant du compte Google et le mail vérifié (ni nom, ni photo, ni jetons Google) ; une connexion Google rejoint le compte au même mail si ce mail a été confirmé ; un compte sans mot de passe confirme sa suppression par une connexion de moins d'un jour.
6. Rappels calendrier : fichier `.ics` généré sur l'appareil (mi-décembre, début avril), avec le lien du site.

## À proposer au propriétaire, sans l'installer d'office

- Budget de performance automatisé (Lighthouse CI ou équivalent), surtout pour le poids de Tesseract.js et de son modèle français.
- Déploiement automatique sur le VPS depuis les releases, et sauvegardes chiffrées vers un autre datacenter.
