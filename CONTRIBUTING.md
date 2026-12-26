# Contribuer à L'État me doit

Merci de vouloir aider ! Pas besoin de savoir coder : la plupart des contributions utiles ne touchent pas au code.

## Aider sans coder

- **Un reçu mal lu** : ouvre une issue « Reçu mal lu » et dis ce que l'appli a lu et ce qu'elle aurait dû lire. **Ne joins jamais un vrai reçu** : il contient ton nom, ton adresse et parfois tes opinions. Recopie seulement la mise en page, avec des données inventées.
- **Une règle fiscale fausse ou dépassée** : ouvre une issue « Règle fiscale à corriger », avec le lien vers la source officielle (impots.gouv.fr, BOFiP, Légifrance).
- **Un texte peu clair** : ouvre une issue « Idée » avec la phrase à changer et ta proposition.
- **Un bug** : ouvre une issue « Bug » avec ce que tu as fait, ce que tu attendais et ce qui s'est passé.

## Lancer le projet

Prérequis : macOS, Node 26, pnpm 12 et Rust (installé avec [rustup](https://rustup.rs)).

```sh
pnpm install
pnpm --filter @letatmedoit/client tauri dev   # l'appli Mac, en développement
pnpm --filter @letatmedoit/client tauri build # le .app et le .dmg
```

| Tâche                         | Commande                    |
| ----------------------------- | --------------------------- |
| Lint / correction automatique | `pnpm lint` / `pnpm format` |
| Vérification des types        | `pnpm check`                |
| Tests unitaires               | `pnpm test`                 |

Les hooks Git lancent le lint et les types avant chaque commit, et vérifient le message de commit et le nom de la branche. Ne les contourne jamais (`--no-verify`) : corrige la cause.

L'organisation du code est décrite dans [docs/architecture.md](docs/architecture.md).

## Règles de code

### Principes

- La solution la plus simple qui marche. Pas d'abstraction pour un besoin futur.
- Avant d'écrire un outil générique, cherche un outil reconnu qui le fait déjà, et propose-le.
- Pas de code mort. Les commentaires disent pourquoi, pas quoi.
- Fonctions de 60 lignes au plus, fichiers de 400 lignes au plus. La configuration du lint fait foi.

### TypeScript et Svelte

- TypeScript strict : pas de `any`, pas de `!` hors des tests, `type` plutôt que `interface`.
- Svelte 5 en runes uniquement (`$state`, `$derived`, `$props`, snippets).
- Les composants affichent, `packages/core` calcule. Aucune règle fiscale dans un composant.
- Montants en centimes entiers (`amountCents`), dates en `YYYY-MM-DD`.
- Composants d'interface : shadcn-svelte d'abord, habillés par les variables du thème. Le fait maison se limite au glisser-déposer et à l'aperçu du reçu.

### Fiscalité

- Les règles sont des données, un fichier par année de don, dans `packages/core/src/tax/rules/`. Aucun chiffre fiscal dans le calcul.
- Chaque règle porte sa source officielle, sa date de vérification et son état (`confirmed` ou `provisional`).
- Chaque année a ses cas de test, calculés à la main depuis la source officielle.
- On ne devine jamais une règle fiscale. En cas de doute, on le signale dans une issue.

### Données

- Aucune donnée de reçu dans les journaux, les messages d'erreur ou les URL.
- L'appli ne fait aucune requête réseau : polices, moteur et modèle de lecture sont embarqués.
- Un échec d'enregistrement est toujours dit à la personne.

### Tests

- Tests unitaires pour `packages/core` (couverture de 100 %) et pour le stockage : une erreur y coûte de l'argent ou des reçus.
- Pour l'interface, seulement les comportements qui comptent, pas le balisage.
- Un test par comportement, nommé en anglais d'après le comportement.
- Un seul test de bout en bout, court : `pnpm --filter @letatmedoit/client test:e2e` ouvre chaque écran et vérifie son titre. Un nouvel écran s'y ajoute. La première fois, installe le navigateur : `pnpm --filter @letatmedoit/client exec playwright install chromium`.

### Accessibilité et textes

- Clavier partout, focus visible, noms lus par VoiceOver, contraste AA, texte à 200 % sans rien couper, `prefers-reduced-motion` respecté. Un statut ne repose jamais sur la seule couleur.
- Textes en français, en phrases courtes, compréhensibles sans rien connaître aux impôts. L'appli vouvoie, la vitrine et les docs tutoient. Non genrés : « vous uniquement », pas « vous seul ».
- Les icônes de l'appli viennent de Solar, en `bold-duotone`, par le composant `Icon` : seules celles qui servent sont copiées dans `solar.json`. Une icône ne remplace jamais un mot.

## Nommage

Anglais pour le code, les commits et les branches. Français pour l'interface, la documentation, les issues et le contenu des PR.

| Élément               | Forme                                            | Exemple                              |
| --------------------- | ------------------------------------------------ | ------------------------------------ |
| Fichier TypeScript    | `camelCase.ts`                                   | `parseReceipt.ts`                    |
| Composant             | `PascalCase.svelte`                              | `ReceiptPreview.svelte`              |
| Test                  | à côté du code, `*.test.ts`                      | `parseReceipt.test.ts`               |
| Constante             | `UPPER_SNAKE_CASE`, avec l'unité                 | `OCR_TIMEOUT_MS`                     |
| Vocabulaire           | `receipt`, `donation`, `taxYear`, `box`, `claim` | `receipt.taxYear`                    |
| Issue                 | verbe à l'infinitif, en français                 | `Vérifier un reçu lu par l'appli`    |
| Branche               | `type/numéro-sujet`                              | `feat/12-check-receipt`              |
| Commit et titre de PR | `type(scope): subject`                           | `feat(client): check a read receipt` |

- **Types** : `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `ci`, `build`.
- **Scopes** : `client`, `site`, `core`, `ui`, `tauri`, `repo`, `deps`.
- **Commits** petits, un seul sujet, à l'impératif, minuscule au début, sans point final ([Conventional Commits](https://www.conventionalcommits.org)).
- **PR** : une par issue, courte, avec le modèle du dépôt et `Closes #12`. Fusion en squash par le mainteneur : le titre de la PR devient le commit de `main`.
- **Aucune signature d'IA** dans les commits, branches, PR, issues, commentaires, versions, changelog, documentation et code. Les coauteurs humains restent les bienvenus. Le hook `commit-msg` et la CI le vérifient avec `scripts/no-ai-signature.sh`.
- Pour mettre une branche à jour : `git fetch origin && git rebase origin/main`, puis `git push --force-with-lease`.
