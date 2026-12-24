# L'État me doit

L'appli lit tes reçus de dons et te dit quel montant écrire dans ta déclaration d'impôts, et dans quelle case. Elle te dit aussi si un don oublié peut encore être réclamé, et jusqu'à quand.

> **En construction.** L'appli Mac n'est pas encore utilisable : on pose en ce moment le socle (lecture des reçus, calcul, règles fiscales). Le suivi est dans les [issues](https://github.com/LeoPenaguin/letatmedoit/issues) et les [jalons](https://github.com/LeoPenaguin/letatmedoit/milestones).

## Ce qu'elle fera

- Lire un reçu fiscal (PDF, photo ou capture) et en tirer l'organisme, le montant, la date et le type de don.
- Additionner tes dons par année et te dire : « Écris ce montant dans cette case ».
- Te guider pas à pas sur le site des impôts, avec les dates limites.
- Te dire comment réclamer une année oubliée, avec un message déjà rédigé.

D'abord sur macOS, avec tes reçus gardés sur ton Mac. Plus tard : d'autres systèmes, et une synchro sur ton propre serveur ou sur le nôtre.

## Tes reçus restent chez toi

L'appli lit tes reçus **sur ton appareil** et ne fait **aucune requête réseau** : rien ne part, pas même vers nous. Tu n'as pas à nous croire sur parole, tu peux le vérifier :

- la politique de sécurité de l'appli interdit toute connexion vers l'extérieur ([`tauri.conf.json`](apps/client/src-tauri/tauri.conf.json), `connect-src`) ;
- l'appli n'a le droit de lire et d'écrire que dans son propre dossier de données et dans un dossier que tu choisis pour un export, d'ouvrir les pages de impots.gouv.fr et son code source dans ton navigateur, de montrer ses propres fichiers dans le Finder et d'ouvrir ses rappels dans Calendrier ([`capabilities/default.json`](apps/client/src-tauri/capabilities/default.json)).

Tes reçus sont rangés en fichiers ordinaires dans `~/Library/Application Support/fr.letatmedoit/`. Ils ne sont pas chiffrés par l'appli : qui a accès à ta session sur le Mac peut les lire.

## Installer

Pas encore de version à télécharger. Pour construire l'appli toi-même, il faut macOS, Node 26, pnpm et [Rust](https://rustup.rs) :

```sh
pnpm install
pnpm --filter @letatmedoit/client tauri build
```

## Aider

Pas besoin de savoir coder : signaler un reçu mal lu, une règle fiscale dépassée ou un texte peu clair aide beaucoup. Tout est expliqué dans [CONTRIBUTING.md](CONTRIBUTING.md). Le projet suit un [code de conduite](CODE_OF_CONDUCT.md). Une faille de sécurité se signale en privé : voir [SECURITY.md](SECURITY.md).

## Licence

[AGPL-3.0](LICENSE) : tu peux réutiliser, modifier et redistribuer ce code, à condition de publier tes modifications sous la même licence, y compris quand il tourne comme service en ligne. Les composants embarqués et leurs licences sont listés dans [THIRD_PARTY.md](THIRD_PARTY.md).

## In English

L'État me doit ("the State owes me") reads French tax receipts for donations, on your own device, and tells you which amount to write in which box of your French tax return. It also tells you whether a forgotten donation can still be claimed. A macOS app comes first, with receipts kept locally and no network request at all. Free and open source under the AGPL-3.0. Work in progress.
