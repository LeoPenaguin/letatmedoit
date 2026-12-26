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
  ui/                     composants shadcn-svelte et base du style, partagés ; le thème de la vitrine. Celui de l'appli est dans apps/client/src/theme.css
docs/                     cadrage, architecture, règles fiscales
```

## Sens des dépendances

`client` et `site` peuvent importer `ui` et `core`. `ui` et `core` n'importent jamais une appli, ni l'un l'autre : une règle ESLint le vérifie.

`core` est séparé pour deux raisons : ses tests tournent dans Node en quelques secondes, sans navigateur, et le futur serveur pourra partager ses types.

## L'appli Mac

- SvelteKit avec `@sveltejs/adapter-static`, `fallback: 'index.html'` et `ssr = false`, comme le demande [le guide Tauri](https://v2.tauri.app/start/frontend/sveltekit/).
- Identifiant `fr.letatmedoit`. `~/Library/Application Support/fr.letatmedoit/` ne garde que les réglages de cet appareil et les fichiers de rappels. Les reçus vivent dans le dossier choisi par la personne.
- Permissions au plus juste : lecture et écriture dans ce dossier et dans ceux que la personne choisit avec le sélecteur du Mac. Le greffon `persisted-scope` garde cet accès après un redémarrage. `requireLiteralLeadingDot` est à `false` pour que l'accès comprenne le dossier caché `.letatmedoit/`.
- Un lien vers une source officielle s'ouvre dans le navigateur (greffon `opener`, limité à `impots.gouv.fr`, à la réponse de Services Publics+ et au code source), jamais dans la fenêtre de l'appli. Le même greffon montre un reçu dans le Finder et ouvre un fichier de rappels dans Calendrier, seulement dans le dossier de données.
- CSP stricte, aucune requête réseau. `'wasm-unsafe-eval'` sert seulement à compiler le WebAssembly de Tesseract.js.
- macOS 14 au minimum. L'appli utilise la version « legacy » de pdf.js, qui embarque les fonctions récentes de JavaScript : elle n'a pas besoin du tout dernier Safari.

## Les reçus en local

```text
<dossier choisi par la personne>/
  2025/scan 42.pdf                le fichier d'un reçu enregistré, sous son nom d'origine
  .letatmedoit/
    format.json                   dit que ce dossier est celui de l'appli
    receipts/<id>/receipt.json    les champs, avec schemaVersion, et le chemin du fichier
    drafts/<id>/                  à vérifier : receipt.json et original.<ext>
    trash/<id>/                   supprimés, récupérables, même forme
    declarations.json             années déclarées, avec les cases, les montants et la version des règles
<dossier de données de l'appli>/
  settings.json                   le dossier choisi
```

- La personne choisit le dossier, sur tous les systèmes : l'appli n'impose rien et le demande au premier reçu. Le contenu est le même partout, avec des noms que Windows accepte aussi : ouvrir le même dossier depuis un autre appareil redonne tout.
- De vrais fichiers, pas IndexedDB : on peut les sauvegarder et les relire sans l'appli.
- Un fichier déjà présent dans le dossier n'est jamais remplacé : le reçu prend le nom suivant, « scan (2).pdf ».
- Changer de dossier copie tout, relit chaque copie, puis seulement retire l'ancien. Ce qui n'a pas pu être relu reste où il était, et l'appli le dit. Les reçus d'avant ce choix, dans le dossier de données, suivent le même chemin.
- Un dossier introuvable (disque débranché, dossier renommé) est signalé, jamais recréé vide : `format.json` est vérifié avant chaque accès. L'appli regarde aussi au lancement, au retour sur sa fenêtre et à chaque changement d'écran, et propose d'en choisir un nouveau.
- La lecture des fichiers déposés appartient à la fenêtre (`reading.svelte.ts`) : elle continue d'un écran à l'autre, un fichier à la fois, et attend qu'un dossier soit choisi.
- Une interface `ReceiptStore` avec deux versions : fichiers via Tauri, et mémoire pour les tests.
- Écriture dans un fichier temporaire, puis renommage : une coupure ne doit rien abîmer.
- Un fichier illisible est signalé et laissé en place, jamais effacé ni ignoré en silence.
- `schemaVersion` dès le premier jour. Une nouvelle version sait lire les anciennes.
- L'export écrit, dans un dossier choisi avec le sélecteur du Mac (greffon `dialog`) : les fichiers par année, `dons.csv` pour un tableur et `dons.json` pour la reprise. La reprise ignore un reçu déjà là, par son identifiant ou comme doublon probable, et ne lit rien hors du dossier choisi.
- Un reçu enregistré se corrige sur place, avec le formulaire qui sert à vérifier les brouillons. Supprimé, il attend dans la corbeille, visible dans les réglages. Récupéré depuis là, il redevient un brouillon à vérifier. Rien ne vide la corbeille.
- Une année déclarée garde ce qui a été déclaré : une mise à jour des règles ne le réécrit pas, l'écart est montré.
- Ces fichiers ne sont pas chiffrés par l'appli, et elle le dit : qui a accès à ta session peut les lire.

## La vitrine

SvelteKit avec `adapter-static` et `prerender = true`. Elle reste lisible sans JavaScript, n'a aucun traceur et ne charge aucune police ailleurs.
