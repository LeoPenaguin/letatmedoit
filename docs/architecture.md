# Architecture

Un seul dépôt, un workspace pnpm. Un dossier n'existe que s'il contient du code.

```text
apps/
  client/                 l'appli : Svelte 5, SvelteKit en mode statique, emballée par Tauri 2
    src/routes/           les écrans
    src/lib/
      reader/             extraction du texte : pdf.js, Tesseract.js
      storage/            lecture et écriture des reçus
      platform/           seul endroit qui appelle Tauri : fichiers, dialogues, système
      components/         composants propres à l'appli
    src-tauri/            l'emballage Tauri, le moins de Rust possible
  site/                   la vitrine : SvelteKit, pages prégénérées
packages/
  core/                   logique pure, sans navigateur ni Tauri
    src/tax/              calcul, sans aucun chiffre fiscal dedans
      rules/              les règles : un fichier de données par année de don
    src/receipts/         modèle d'un reçu, doublons, récapitulatif, échéances
    src/parsing/          du texte aux champs : organisme, montant, date
    src/format/           montants et dates en français
  ui/                     thème et composants shadcn-svelte, partagés
docs/                     cadrage, architecture, règles fiscales
```

## Sens des dépendances

`client` et `site` peuvent importer `ui` et `core`. `ui` et `core` n'importent jamais une appli, ni l'un l'autre : une règle ESLint le vérifie.

`core` est séparé pour deux raisons : ses tests tournent dans Node en quelques secondes, sans navigateur, et le futur serveur pourra partager ses types.

## L'appli Mac

- SvelteKit avec `@sveltejs/adapter-static`, `fallback: 'index.html'` et `ssr = false`, comme le demande [le guide Tauri](https://v2.tauri.app/start/frontend/sveltekit/).
- Identifiant `fr.letatmedoit` : les données vivent dans `~/Library/Application Support/fr.letatmedoit/`.
- Permissions au plus juste : lecture et écriture dans ce dossier seulement.
- Un lien vers une source officielle s'ouvre dans le navigateur (greffon `opener`, limité à `impots.gouv.fr`), jamais dans la fenêtre de l'appli. Le même greffon montre un reçu dans le Finder et ouvre un fichier de rappels dans Calendrier, seulement dans le dossier de données.
- CSP stricte, aucune requête réseau. `'wasm-unsafe-eval'` sert seulement à compiler le WebAssembly de Tesseract.js.
- macOS 14 au minimum. L'appli utilise la version « legacy » de pdf.js, qui embarque les fonctions récentes de JavaScript : elle n'a pas besoin du tout dernier Safari.

## Les reçus en local

```text
<dossier de données de l'appli>/
  receipts/<id>/receipt.json      les champs, avec schemaVersion
  receipts/<id>/original.<ext>    le fichier d'origine, jamais modifié
  drafts/<id>/                    même forme, à vérifier
  trash/<id>/                     supprimés, récupérables
  declarations.json               années déclarées, avec les cases, les montants et la version des règles
  settings.json                   réglages, dont le dossier de la copie visible
```

- De vrais fichiers, pas IndexedDB : on peut les sauvegarder et les relire sans l'appli.
- Une interface `ReceiptStore` avec deux versions : fichiers via Tauri, et mémoire pour les tests.
- Écriture dans un fichier temporaire, puis renommage : une coupure ne doit rien abîmer.
- Un fichier illisible est signalé et laissé en place, jamais effacé ni ignoré en silence.
- `schemaVersion` dès le premier jour. Une nouvelle version sait lire les anciennes.
- L'export écrit, dans un dossier choisi avec le sélecteur du Mac (greffon `dialog`) : les fichiers par année, `dons.csv` pour un tableur et `dons.json` pour la reprise. La reprise ignore un reçu déjà là, par son identifiant ou comme doublon probable, et ne lit rien hors du dossier choisi.
- Copie visible, en option et désactivée par défaut : chaque reçu enregistré est aussi copié, rangé par année, dans un dossier choisi. Une copie déjà là n'est jamais réécrite, et supprimer un reçu n'efface pas sa copie. Corriger sa date ou son organisme ajoute une copie sous le nouveau nom, à côté de l'ancienne. Le greffon `persisted-scope` garde l'accès à ce dossier après un redémarrage.
- Un reçu enregistré se corrige sur place, dans l'écran qui sert à vérifier les brouillons. Supprimé, il attend dans la corbeille, visible dans les réglages. Récupéré depuis là, il redevient un brouillon à vérifier. Rien ne vide la corbeille.
- Une année déclarée garde ce qui a été déclaré : une mise à jour des règles ne le réécrit pas, l'écart est montré.
- Ces fichiers ne sont pas chiffrés par l'appli, et elle le dit : qui a accès à ta session peut les lire.

## La vitrine

SvelteKit avec `adapter-static` et `prerender = true`. Elle reste lisible sans JavaScript, n'a aucun traceur et ne charge aucune police ailleurs.
