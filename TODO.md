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

- [ ] **Excédent au-delà du plafond de 75 %** : le reporter soi-même en 7UF, ou l'administration le bascule-t-elle seule à 66 % ? Les sources lues (BOFiP, impots.gouv.fr) donnent la règle de calcul, pas la manière de remplir. À trancher avec la notice 2042-RICI avant d'afficher les montants à recopier.
- [ ] **Dons 2026** : cases 7UF et 7UD et date limite du 3 juin 2027 supposées (`provisional: true`), à vérifier quand le calendrier et le formulaire 2027 sortent (avril 2027).
- [ ] **Date limite de la déclaration 2024** (dons 2023) : 6 juin 2024, tirée du dossier de presse, à recouper avec impots.gouv.fr.
- [ ] **Cases 2023 et 2024** (7UF, 7UD) : reprises de la pratique constante, pas encore recoupées avec les notices 2042-RICI de ces années.
- [ ] **Dons non gérés** : partis politiques (7UH, 66 %, 7 500 € par personne et 15 000 € par foyer), patrimoine religieux (7UJ), Mayotte (7UO), organismes européens (7VA, 7VC). Le cadrage attribue à tort 7UH aux violences domestiques.
- [ ] **Violences domestiques** : 75 % depuis le 15 février 2025, plafond commun avec l'aide aux personnes en difficulté (BOFiP, service-public.gouv.fr), mais impots.gouv.fr les range parmi les dons à 66 % sans case propre. Case à confirmer.
- [ ] **Revenu imposable** : le calcul applique la limite de 20 % si on le lui donne ; reste à décider si on le demande (donnée à minimiser). Le report de l'excédent sur 5 ans d'une année sur l'autre n'est pas calculé.

## À surveiller

- **Mode sans compte, encore absent** : corriger ou supprimer un reçu, voir le fichier d'un reçu, export .zip et récap PDF, détection des doublons, compte à rebours, tutoriel de déclaration. Les montants par case s'affichent alors que la question de l'excédent au-delà du plafond de 75 % (voir plus haut) n'est pas tranchée.
- **Interface** : thème shadcn-svelte neutre par défaut, en attendant une identité visuelle.
- **Migrations en production** : le conteneur ne joue pas encore les migrations (drizzle-kit est une dépendance de dev). À brancher avec la première migration, par le migrateur de `drizzle-orm` au démarrage, et à documenter dans le README.
- **CI** : l'étape `pnpm db:migrate` est sautée tant que `drizzle/` n'existe pas ; elle s'active seule avec la première migration.
- **Icône** : provisoire (un « € » en SVG), à remplacer quand l'identité visuelle sera choisie. Les écrans d'accueil iOS préfèrent une icône PNG (`apple-touch-icon`).
- **AGPL, article 13** : l'interface doit offrir un lien vers le code source.
- **Cadrage** : la partie connexion cite encore lien magique, passkeys et Apple ; décision actuelle dans `CLAUDE.md` (mail + mot de passe, Google).
