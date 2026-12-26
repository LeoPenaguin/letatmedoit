# L'État me doit

L'appli lit tes reçus de dons et te dit quel montant écrire dans ta déclaration d'impôts, et dans quelle case. Elle te dit aussi si un don oublié peut encore être réclamé, et jusqu'à quand.

> **Première version.** L'appli Mac se télécharge et s'utilise, mais elle est jeune : vérifie toujours ce qu'elle a lu avant de déclarer. Le suivi est dans les [issues](https://github.com/LeoPenaguin/letatmedoit/issues) et les [jalons](https://github.com/LeoPenaguin/letatmedoit/milestones).

## Ce qu'elle fait

- Lit un reçu fiscal (PDF, photo ou capture) et en tire l'organisme, le montant, la date et le type de don.
- Additionne tes dons par année et te dit : « Écris ce montant dans cette case ».
- Te guide pas à pas sur le site des impôts, avec les dates limites.
- Te dit comment réclamer une année oubliée, avec un message déjà rédigé.

Sur macOS pour l'instant, avec tes reçus gardés sur ton Mac. Plus tard : d'autres systèmes, et une synchro sur ton propre serveur ou sur le nôtre.

## Tes reçus restent chez toi

L'appli lit tes reçus **sur ton appareil** et ne fait **aucune requête réseau** : rien ne part, pas même vers nous. Tu n'as pas à nous croire sur parole, tu peux le vérifier :

- la politique de sécurité de l'appli interdit toute connexion vers l'extérieur ([`tauri.conf.json`](apps/client/src-tauri/tauri.conf.json), `connect-src`) ;
- l'appli n'a le droit de lire et d'écrire que dans son propre dossier de données et dans les dossiers que tu choisis, d'ouvrir dans ton navigateur les pages de impots.gouv.fr, une réponse officielle de Services Publics+ et son code source, de montrer ses propres fichiers dans le Finder et d'ouvrir ses rappels dans Calendrier ([`capabilities/default.json`](apps/client/src-tauri/capabilities/default.json)).

Tes reçus sont de simples fichiers, dans le dossier de ton choix, rangés par année et sous leur nom d'origine. L'appli ne les chiffre pas : qui a accès à ce dossier peut les lire. Si tu choisis un dossier synchronisé, comme iCloud Drive ou Dropbox, c'est ce service qui envoie tes fichiers, pas l'appli.

## Installer

[Télécharge l'appli pour Mac](https://github.com/LeoPenaguin/letatmedoit/releases/latest/download/letatmedoit-mac.dmg) (macOS 14 ou plus récent). Au premier lancement, macOS la bloque : [voici comment l'ouvrir](docs/installer.md#ouvrir-lappli-la-première-fois).

Pour la construire toi-même, il faut macOS, Node 26, pnpm et [Rust](https://rustup.rs) :

```sh
pnpm install
pnpm --filter @letatmedoit/client tauri build
```

## Aider

Pas besoin de savoir coder : signaler un reçu mal lu, une règle fiscale dépassée ou un texte peu clair aide beaucoup. Tout est expliqué dans [CONTRIBUTING.md](CONTRIBUTING.md). Le projet suit un [code de conduite](CODE_OF_CONDUCT.md). Une faille de sécurité se signale en privé : voir [SECURITY.md](SECURITY.md).

## Licence

[AGPL-3.0](LICENSE) : tu peux réutiliser, modifier et redistribuer ce code, à condition de publier tes modifications sous la même licence, y compris quand il tourne comme service en ligne. Les composants embarqués et leurs licences sont listés dans [THIRD_PARTY.md](THIRD_PARTY.md).

## In English

L'État me doit ("the State owes me") reads French tax receipts for donations, on your own device, and tells you which amount to write in which box of your French tax return. It also tells you whether a forgotten donation can still be claimed. The macOS app keeps receipts locally and makes no network request at all. Other systems will follow. Free and open source under the AGPL-3.0. First version, still young.
