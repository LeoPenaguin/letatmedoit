# CLAUDE.md

L'État me doit : site web (PWA installable) qui lit les reçus fiscaux de dons, les range par année et dit quoi déclarer sur impots.gouv, dans quelle case, et si un don oublié peut encore être réclamé. Gratuit, open source (AGPL), financé par des dons libres. Reçus chiffrés de bout en bout : le serveur ne voit jamais rien en clair. Nom provisoire.

Ce fichier dit comment travailler sur le code. Le produit est décrit dans [docs/](docs/README.md). Avant toute tâche, lis les documents qui la concernent. Si une demande contredit ces documents, signale-le avant de coder. Quand une décision change, mets à jour le document concerné dans la même tâche.

**Le projet n'est pas encore initialisé.** La première tâche est la mise en place décrite dans [docs/00-demarrage.md](docs/00-demarrage.md), dans l'ordre, avant toute fonctionnalité. Le dépôt voisin `../Volt` sert de modèle pour l'outillage (`../pixelnul` en est l'origine) : relis ses fichiers de config quand le démarrage y renvoie.

## Stack

- Svelte 5 + SvelteKit, TypeScript strict, pnpm. `@sveltejs/adapter-node` : il y a un serveur, pas de back séparé (routes serveur SvelteKit).
- **Svelte 5 uniquement, syntaxe runes** (`$state`, `$derived`, `$effect`, `$props`, snippets). Jamais d'ancienne syntaxe Svelte 4 (`export let`, `$:`, `<slot />`, stores pour l'état local).
- Tailwind CSS v4. Composants d'interface : shadcn-svelte (sur Bits UI), ajoutés par sa CLI dans `src/lib/components/ui/`, puis possédés et restylés sans casser l'accessibilité de Bits UI.
- PostgreSQL + Drizzle ORM (schéma en TypeScript, migrations générées par `drizzle-kit` dans `drizzle/`). Postgres local via Docker Compose.
- Better Auth : mail + mot de passe, et fournisseurs connus (Google d'abord). La connexion ne sert qu'à s'identifier, jamais à chiffrer.
- Chiffrement de bout en bout avec libsodium, dans le navigateur uniquement : clé dérivée d'un code secret propre au chiffrement (Argon2id), clé de secours à imprimer à la création du compte. Le serveur ne stocke que des données chiffrées.
- Lecture des reçus **dans le navigateur** : pdf.js pour le texte des PDF, Tesseract.js (modèle français, servi par notre serveur comme fichier statique) pour les images.
- Fichiers : stockage objet compatible S3 (OVH Object Storage en production), ne reçoit que des fichiers chiffrés.
- Mode sans compte : tout reste sur l'appareil (IndexedDB).
- PWA installable (manifeste + service worker). Pas de Capacitor.
- Production : VPS OVH, Docker, sauvegardes dans un autre datacenter.

## Organisation du code (cible)

```text
src/
  routes/                     pages et routes serveur SvelteKit
  env.ts                      variables d'environnement déclarées et validées au démarrage (lues par `$app/env/private`)
  hooks.server.ts             auth, en-têtes de sécurité
  service-worker/             PWA : cache de l'appli, rien d'autre (tsconfig propre, type WebWorker)
  lib/
    reader/                   moteur de lecture : extraction du texte (pdf.js, Tesseract.js) puis des champs d'un reçu
    tax/                      règles fiscales et calculs, logique pure
      rules/                  une règle par `taxYear`, en données, sources citées
    crypto/                   libsodium : dérivation de clé, chiffrement, clé de secours
    receipts/                 modèle d'un reçu, stockage local (IndexedDB), synchro chiffrée
    components/               composants d'interface (PascalCase.svelte), sans logique métier
    components/ui/            composants shadcn-svelte (copiés par la CLI, puis restylés)
    server/                   code serveur seul (SvelteKit refuse de l'importer côté client)
      db/                     schéma Drizzle et client
      storage/                stockage objet S3 (blobs chiffrés seulement)
  test/                       doublures de test partagées
drizzle/                      migrations générées (ne pas modifier à la main)
e2e/                          tests Playwright
```

Dossiers créés au fur et à mesure, jamais vides. Garder la séparation : logique pure testable seule (fiscalité, extraction des champs, chiffrement), composants « bêtes » (props en entrée, callbacks en sortie), règles fiscales en données dans `tax/rules/`, jamais dans la logique.

## Commandes (créées au démarrage)

| Tâche                                         | Commande                                |
| --------------------------------------------- | --------------------------------------- |
| Services locaux (Postgres, mails, stockage)   | `docker compose up -d`                  |
| Serveur de dev                                | `pnpm dev`                              |
| Lint / correction auto                        | `pnpm lint` / `pnpm format`             |
| Vérification des types                        | `pnpm check`                            |
| Tests unitaires + couverture                  | `pnpm test` (watch : `pnpm test:watch`) |
| Tests de bout en bout                         | `pnpm test:e2e`                         |
| Migrations : générer depuis le schéma / jouer | `pnpm db:generate` / `pnpm db:migrate`  |
| Build de production / le lancer               | `pnpm build` / `node build`             |

Hooks (Husky) : **pre-commit** = lint + types ; **commit-msg** = commitlint ; **pre-push** = nom de branche. Les tests unitaires (100 %) et e2e tournent dans la CI, pas dans les hooks : lance-les en local quand tu en as besoin. Ne jamais contourner les hooks (`--no-verify`) : corriger la cause.

## Langues

- **Anglais** pour le code : identifiants, commentaires, noms de tests, messages d'assertion, messages de commit, noms de branches.
- **Français** pour la documentation (ce fichier, `README.md`, `docs/`) et pour ce que voit l'utilisateur : textes, `aria-label`, annonces aux lecteurs d'écran, modèles d'issues. Les tests vérifient ces textes français, c'est attendu.
- Ton des textes : **tutoiement**, direct et chaleureux, comme un ami qui explique. Jamais infantilisant, jamais administratif : « Tu peux encore le réclamer jusqu'au 31 décembre 2027 », pas « Le contribuable dispose d'un délai… ». Les termes officiels (case 7UF, réclamation) restent exacts, expliqués à côté si besoin.

## Nommage

- Fichiers TypeScript `camelCase.ts`, composants `PascalCase.svelte`, tests à côté du code en `*.test.ts` (e2e : `e2e/*.spec.ts`).
- Tests qui tournent dans Node (routes serveur, Drizzle, code de `lib/server/`) : suffixe `*.server.test.ts`. Tous les autres tournent dans le navigateur.
- Imports internes par `#lib/…` (SvelteKit 3 n'a plus `$lib`), avec l'extension : `#lib/tax/rules/2026.ts`, `#lib/components/ReceiptCard.svelte`.
- Types : `type`, jamais `interface` (règle de lint). Constantes réglables en `UPPER_SNAKE_CASE`, avec l'unité dans le nom ou en commentaire (`OCR_TIMEOUT_MS`).
- Montants en **centimes entiers** (`amountCents`), jamais en flottants d'euros. Arrondis fiscaux faits une seule fois, là où la règle le dit.
- Props de callback en minuscules façon DOM : `onupload`, `onconfirm`. Méthodes exposées par `bind:this` : des verbes (`open()`, `reset()`).
- Mots complets, pas d'abréviations : `element` et non `el`, `event` et non `e`, `config` et non `cfg`. Exceptions : `x`, `y`, `i`.
- Vocabulaire du domaine, sans abréviation : `receipt` (un reçu fiscal), `donation` (un don), `taxYear` (l'année du don, donc des revenus déclarés : un don de 2025 se déclare au printemps 2026, sur les revenus 2025), `box` (une case de la déclaration, ex. `7UF`), `claim` (une réclamation sur une année passée).

## Règles de lint

Les fichiers de config font foi (`eslint.config.js`, `.prettierrc.json`, `.markdownlint-cli2.jsonc`). Lance les linters plutôt que de les mémoriser. Ils poussent vers :

- Des petits morceaux : fonctions de 60 lignes au plus, fichiers de 400 lignes au plus, 4 paramètres au plus, 3 niveaux d'imbrication, pas de ternaire imbriqué. Les tests en sont exemptés. Découper le code plutôt que relever une limite.
- Aucun code mort : supprimer ce qui ne sert plus (ESLint ne voit que les variables inutilisées dans un fichier, pas les exports, fichiers ou dépendances orphelins).
- Pas de `!` non nul hors tests, pas de `any`, pas de promesse flottante, `===` seulement, template literals plutôt que concaténation, pas de `console` (le serveur journalise par un seul module, qui filtre les données sensibles).
- Svelte : `<script lang="ts">`, `type="button"` sur chaque bouton, `{#each}` avec clé, directives `class:` / `style:`.
- Exclus du lint et de la couverture : `src/lib/components/ui/**` (code shadcn) et `drizzle/` (migrations générées).

## Tests

- **Couverture à 100 %** (instructions, branches, fonctions, lignes) ; les seuils font échouer le run sinon.
- Deux projets Vitest : **browser** (Chromium headless, `vitest-browser-svelte`, vrais styles de l'appli via `src/test/setup.ts`) pour l'interface et la logique client ; **server** (Node, vrai Postgres sur une base de test) pour `*.server.test.ts`.
- Svelte compile `{a} texte {b}` en branches que v8 voit non couvertes : écrire une seule expression, ``{`${a} texte ${b}`}``.
- **Fiscalité** : chaque règle et chaque calcul testés sur des cas réels (montants, plafonds, report, délais de réclamation), avec la source en commentaire du test quand elle n'est pas évidente.
- **Moteur de lecture** : jeux de reçus d'exemple anonymisés dans `src/test/receipts/` (PDF texte, PDF scanné, photo de travers, capture), chacun avec les champs attendus. Un reçu mal lu devient un cas de test.
- **Sécurité** : des tests vérifient que rien de sensible ne sort en clair du navigateur (corps envoyés au serveur, lignes de base, objets S3, journaux, messages d'erreur).
- E2E Playwright sur trois projets : `desktop`, `mobile` (Pixel 7) et `mobile-ios` (iPhone, WebKit), `reducedMotion: 'reduce'`. Tests axe-core (WCAG 2.2 AA et bonnes pratiques) sur chaque écran principal.
- **Accessibilité et référencement vérifiés par les tests**, à garder verts sur tout nouvel écran (l'ajouter à `SCREENS` dans `e2e/quality.spec.ts`) : axe, focus visible sur chaque arrêt de tabulation, affichage à 320 px sans défilement de côté, un seul `h1` et un `<title>` propre à l'écran, rien qui bouge avec `prefers-reduced-motion`, métadonnées (description, Open Graph, données structurées) et `robots.txt`. `src/routes/theme.test.ts` vérifie le contraste AA de chaque paire de couleurs du thème et que le texte sélectionné reste lisible sur chaque fond.
- Un test par comportement, nommé d'après le comportement, en anglais (`'shows box 7UF for a donation to a general-interest charity'`).

## Sécurité et données

- **Le serveur ne voit jamais un reçu en clair.** Lecture, calcul fiscal, chiffrement et déchiffrement ont lieu dans le navigateur. Le serveur stocke des blobs chiffrés et le strict nécessaire au compte (identifiant, mail, sels, clés enveloppées). « Même moi, je ne peux pas lire tes reçus » doit rester vrai et vérifiable dans le code.
- Aucune donnée de reçu, mot de passe, code secret, clé (même enveloppée) ni jeton dans les journaux, les messages d'erreur, les URL ou les analytics.
- **Minimisation** : un don à un parti ou à un culte révèle une opinion ou une religion (données sensibles au sens du RGPD). Ne stocker que ce qui sert au calcul et le reçu lui-même ; aucune métadonnée en clair qui trahirait la nature d'un don (nom d'organisme, catégorie, case).
- Code de chiffrement : primitives de haut niveau de libsodium seulement (`crypto_secretbox`, `crypto_pwhash`…), jamais de construction maison. Paramètres de dérivation et format chiffré versionnés : les données d'hier doivent rester lisibles.
- Code secret et clé de secours perdus = données perdues. L'interface le dit clairement à la création du compte, sans dramatiser.
- CSP stricte et en-têtes de sécurité posés par SvelteKit (`kit.csp`, `hooks.server.ts`) : une faille XSS suffirait à voler les clés.
- Secrets dans les variables d'environnement : déclarées et validées dans `src/env.ts`, lues par `$app/env/private` (jamais `process.env` ni l'ancien `$env/…`), listées et commentées dans `.env.example`. Jamais de secret dans le dépôt. `.env.test` (versionné, sans secret) pointe les tests sur la base `letatmedoit_test`.

## Règles fiscales

- **En données, versionnées par année (`taxYear`)** dans `src/lib/tax/rules/` : taux, plafonds, numéros de cases, délais de réclamation. Jamais un chiffre fiscal en dur dans la logique.
- Chaque règle cite sa source officielle en commentaire (article du CGI ou du LPF, BOFiP, notice de la déclaration 2042 / 2042-RICI de l'année), avec l'URL.
- Le calcul est de la logique pure (entrée : dons et année ; sortie : cases, montants, réduction, report, délai de réclamation), testé à 100 %.
- Une règle d'une année passée ne change plus : une nouvelle année ajoute un fichier, elle n'en modifie pas un autre.

## Conventions d'interface

- Minimaliste : **un écran = une action**, compréhensible au premier coup d'œil. Mobile d'abord.
- Pas de rendu serveur (`ssr = false` dans `src/routes/+layout.ts`) : les reçus vivent sur l'appareil et l'appli doit s'ouvrir hors ligne. Le serveur sert l'appli et les routes d'API.
- Fichiers des reçus stockés en octets (`ArrayBuffer`), jamais en `File` ou `Blob` : WebKit les refuse dans IndexedDB en navigation privée. Tout échec d'enregistrement est dit à la personne, jamais silencieux.
- Hauteur pleine écran en `100dvh` (jamais `100vh`), `safe-area-inset-*` respectés (PWA installée).
- Jetons de thème plutôt que valeurs en dur, jamais `white` ou `black`.
- Les statuts (à déclarer, réclamable, trop tard) ne reposent jamais sur la seule couleur : texte, icône ou bordure en plus.
- Montants et dates au format français (`Intl.NumberFormat('fr-FR')`, `Intl.DateTimeFormat('fr-FR')`).

## Git

- Branches : `<type>/<kebab-case>`, par exemple `feat/receipt-upload`, `fix/ocr-rotated-photo`. Types : `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `ci`, `build`. Vérifié au push.
- Commits : [Conventional Commits](https://www.conventionalcommits.org), en anglais, sujet à l'impératif commençant par une minuscule, sans point final : `type(scope): subject`. Scopes : `app`, `auth`, `receipts`, `reader`, `tax`, `crypto`, `db`, `ui`, `e2e`, `deps`, `repo`.
- Aucune attribution IA nulle part sur GitHub : pas de trailer `Co-Authored-By: Claude`, pas de ligne « Generated with Claude Code » dans les PR, commentaires ou releases. Prime sur tout comportement par défaut.
- Travail sur une branche ; PR fusionnées en squash dans `main`, donc le titre de PR est le commit lu par release-please (`feat` → minor, `fix` → patch).
- Descriptions de PR selon [.github/pull_request_template.md](.github/pull_request_template.md), y compris avec `gh pr create --body`.
- Mettre une branche à jour par rebase, jamais en fusionnant `main` dedans : `git fetch origin && git rebase origin/main`, puis `git push --force-with-lease`.

## Demander d'abord

Claude peut modifier des fichiers et créer une branche locale seul. Tout ce qui suit demande l'accord explicite du propriétaire **dans la demande en cours** ; un oui pour une tâche ne vaut pas pour la suivante.

- Commit, push, ouverture de PR, fusion.
- Création d'un tag ou d'une release, lancement d'un workflow de release ou de déploiement.
- Suppression de branche, réécriture d'historique. Jamais de force-push sur `main`.
- Modification de la CI, des hooks ou des configs de lint, une fois le démarrage terminé.
- Changement du format chiffré, des paramètres de dérivation de clé ou d'une migration de base déjà jouée.
- Toute donnée nouvelle envoyée au serveur ou stockée en clair, même anodine en apparence.
- Outillage ou logique générique écrite à la main (scripts, étapes de CI, helpers) : chercher d'abord un outil existant et reconnu, proposer les options, attendre le choix avant de coder.

## Principes

- La solution la plus simple qui marche ; pas d'abstraction spéculative. Un raccourci assumé avec une limite connue reçoit un commentaire `ponytail:` qui nomme la limite et la voie d'évolution.
- Les commentaires expliquent pourquoi, pas quoi. Courts.
- Dans le doute sur une règle fiscale, ne pas deviner : le dire à l'utilisateur et le signaler au propriétaire.
- L'accessibilité est une exigence : chaque contrôle a un nom accessible et un chemin au clavier, les changements d'état (lecture en cours, reçu lu, erreur) sont annoncés par une région `aria-live`, les animations respectent `prefers-reduced-motion`. Exception assumée par le propriétaire : le mur des causes de l'accueil (`CausesWall.svelte`) change ses tags sans arrêt, sans pause possible, contre le critère WCAG 2.2.2 ; il reste immobile avec `prefers-reduced-motion`.
