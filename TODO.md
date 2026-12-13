# TODO

Points à surveiller et limites connues. Supprimer un point une fois traité.

Les raccourcis assumés du code portent un commentaire `ponytail:` (`grep -rn "ponytail:" src`).

## À décider avec le propriétaire

- [ ] **Stockage objet local** compatible S3 : MinIO ne publie plus d'images Docker communautaires ; comparer Garage, SeaweedFS…
- [ ] **Envoi des mails** (vérification d'adresse, mot de passe oublié) : prestataire, et capteur de mails local (Mailpit) dans `compose.yaml`.
- [ ] **Mesure d'audience** : nombre d'utilisateurs, de reçus déposés, fonctionnalités utilisées, sans rien révéler des reçus. Options à proposer.
- [ ] **Budget de performance** automatisé (Lighthouse CI ou équivalent), surtout pour Tesseract.js et son modèle.
- [ ] **Déploiement** sur le VPS depuis les releases, et sauvegardes vers un autre datacenter.
- [ ] **`FUNDING.yml`** quand le lien Liberapay existera.

## Règles fiscales à vérifier

- [ ] **Case 7UH** : le cadrage l'attribue aux victimes de violences domestiques ; elle a longtemps servi aux partis politiques. Vérifier dans la notice 2042-RICI de chaque année.
- [ ] **Partis politiques** : case et plafond propres (7 500 € par personne), absents du cadrage. Le moteur de lecture ne peut pas distinguer le taux sur la seule mention « article 200 ».
- [ ] **Plafond du taux de 75 %** : 2 000 € selon le cadrage, à confirmer par la source pour chaque année.
- [ ] **Revenu imposable** (limite de 20 %) et **report sur 5 ans** de l'excédent : à demander, en minimisant ce qui est stocké.

## À surveiller

- **Migrations en production** : le conteneur ne joue pas encore les migrations (drizzle-kit est une dépendance de dev). À brancher avec la première migration, par le migrateur de `drizzle-orm` au démarrage, et à documenter dans le README.
- **CI** : l'étape `pnpm db:migrate` est sautée tant que `drizzle/` n'existe pas ; elle s'active seule avec la première migration.
- **Icône** : provisoire (un « € » en SVG), à remplacer quand l'identité visuelle sera choisie. Les écrans d'accueil iOS préfèrent une icône PNG (`apple-touch-icon`).
- **AGPL, article 13** : l'interface doit offrir un lien vers le code source.
- **Cadrage** : la partie connexion cite encore lien magique, passkeys et Apple ; décision actuelle dans `CLAUDE.md` (mail + mot de passe, Google).
