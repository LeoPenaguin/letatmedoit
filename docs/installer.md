# Le fichier d'installation

L'appli Mac s'installe avec un `.dmg`, construit par la CI à partir du code public : le workflow [`mac-app.yml`](../.github/workflows/mac-app.yml) tourne à chaque fusion dans `main`, ou à la demande.

## Récupérer le `.dmg`

1. Dans l'onglet « Actions » du dépôt, ouvre la dernière exécution réussie de « Mac app ».
2. Télécharge l'artefact `dmg`. Il contient le `.dmg` et son empreinte `.sha256`.
3. Compare l'empreinte : `shasum -a 256 -c "L'État me doit_<version>_universal.dmg.sha256"` doit répondre `OK`.

Le même `.dmg` marche sur les Mac Apple Silicon et Intel, à partir de macOS 14.

## Ouvrir l'appli la première fois

L'appli est signée « ad hoc », pas encore avec un certificat Apple. Au premier lancement, macOS refuse de l'ouvrir :

1. Glisse l'appli dans « Applications », puis ouvre-la une fois.
2. Ouvre « Réglages Système », puis « Confidentialité et sécurité ».
3. En bas, à côté du message sur L'État me doit, clique sur « Ouvrir quand même ».

Ensuite, elle s'ouvre normalement.

## Plus tard : la signature Apple

Pour que macOS l'ouvre sans ces étapes, il faudra :

- un compte Apple Developer, payant, à demander avant tout achat ;
- signer l'appli avec un certificat « Developer ID Application » (`bundle.macOS.signingIdentity` dans `tauri.conf.json`) ;
- la faire vérifier par Apple (« notarisation »), puis agrafer le résultat au `.dmg` ;
- garder le certificat et les identifiants dans les secrets du dépôt, jamais dans le code.

Rien de tout ça n'est fait pour l'instant.
