# TODO

Points à surveiller et limites connues. Supprimer un point une fois traité.

Les raccourcis assumés du code portent un commentaire `ponytail:` (`grep -rn "ponytail:" src`).

## À décider avec le propriétaire

- [ ] **Mesure d'audience** : nombre d'utilisateurs, de reçus déposés, fonctionnalités utilisées, sans rien révéler des reçus. Options à proposer.
- [ ] **Budget de performance** automatisé (Lighthouse CI ou équivalent), surtout pour Tesseract.js et son modèle.
- [ ] **Déploiement** sur le VPS depuis les releases, et sauvegardes vers un autre datacenter.
- [ ] **`FUNDING.yml`** quand le lien Liberapay existera.

## Accessibilité

- [ ] **Mur des causes sans pause** (accueil) : contraire au critère WCAG 2.2.2, choix assumé (voir `CLAUDE.md`). À revoir si des personnes s'en plaignent.
- [ ] **Libellé « [X] Déclaré »** (`src/lib/components/YearSection.svelte`) : les crochets imitent une case cochée, mais un lecteur d'écran les lit tels quels (« crochet X crochet, déclaré »). Garder le visuel et donner un texte simple aux lecteurs d'écran (« Déclaré »).

## Règles fiscales à vérifier

- [ ] **Dons 2026** : cases 7UF et 7UD et date limite du 3 juin 2027 supposées (`provisional: true`), à vérifier quand le calendrier et le formulaire 2027 sortent (avril 2027).
- [ ] **Date limite de la déclaration 2024** (dons 2023) : 6 juin 2024, tirée du dossier de presse, à recouper avec impots.gouv.fr.
- [ ] **Cases 2023 et 2024** (7UF, 7UD) : reprises de la pratique constante, pas encore recoupées avec les notices 2042-RICI de ces années.
- [ ] **Dons non gérés** : partis politiques (7UH, 66 %, 7 500 € par personne et 15 000 € par foyer), patrimoine religieux (7UJ), Mayotte (7UO), organismes européens (7VA, 7VC). Le cadrage attribue à tort 7UH aux violences domestiques.
- [ ] **Violences domestiques** : 66 % (7UF) jusqu'au 14 février 2025, puis 75 % avec l'aide aux personnes en difficulté (7UD jusqu'au 13 octobre 2025, 7UQ ensuite ; brochure pratique IR 2026). Le formulaire ne les distingue pas encore : il faudrait un type de don de plus, ou une aide qui les cite sous le 75 % avec la date.
- [ ] **Revenu imposable** : le calcul applique la limite de 20 % si on le lui donne ; reste à décider si on le demande (donnée à minimiser). Le report de l'excédent sur 5 ans d'une année sur l'autre n'est pas calculé.

## À surveiller

- **Lecture des reçus, encore absente** : reçus sur plusieurs dons ou plusieurs années (un reçu récapitulatif annuel est daté du dernier jour de la période, avec son total), scans de plus de 3 pages, photos tournées d'un quart de tour (le redressement ne corrige qu'une légère inclinaison), formats d'image que le navigateur ne sait pas ouvrir (HEIC hors Safari). Les tests ne tournent que sur des reçus fictifs : ajouter de vrais reçus anonymisés dès qu'il y en a, chaque reçu mal lu devient un cas de test. Sans eux, les indices de repli (nom d'organisme deviné d'après « Association… » ou « X certifie avoir reçu », seul montant ou seule date du reçu) ne sont pas mesurés.
- **Brouillons** (plusieurs reçus déposés d'un coup) : gardés sur l'appareil seulement, pas synchronisés ni exportés. Un brouillon commencé sur le téléphone ne se retrouve pas sur l'ordinateur.
- **Poids de la lecture** : pdf.js environ 1,3 Mo, Tesseract.js environ 4 Mo (cœur 3,9 Mo, modèle français 0,7 Mo). Chargés seulement au premier fichier déposé, mais le service worker met tout en cache dès l'installation (environ 6 Mo) pour lire hors ligne. À revoir avec le budget de performance.
- **Connexion Google, à essayer pour de vrai** : les tests ne peuvent pas passer par Google. Créer le client OAuth (voir `.env.example`), puis vérifier à la main la création de compte, la liaison avec un compte au même mail et la suppression d'un compte Google.
- **Synchro, limites connues** : la copie la plus récente d'un reçu gagne en entier (pas de fusion champ par champ si le même reçu change sur deux appareils entre deux synchros) ; elle ne tourne qu'à l'ouverture de l'accueil, rien en arrière-plan ni de nouvel essai automatique hors ligne ; les marques de suppression restent dans `synced_items`. Taille d'un reçu envoyé limitée par `BODY_SIZE_LIMIT` (20 Mo, `Dockerfile`).
- **CSP** : `script-src` autorise `'wasm-unsafe-eval'`, nécessaire à libsodium (WebAssembly dans la page). Le `eval` JavaScript reste interdit.
- **Mode sans compte, encore absent** : export .zip et récap PDF, compte à rebours, tutoriel de déclaration.
- **Interface** : thème « Cerfa sur papier » (encre noire sur papier, bleu électrique pour les actions, jaune fluo pour les repères, cases carrées ; `src/routes/layout.css`). Polices Anton, Archivo et JetBrains Mono servies par l'appli (`static/fonts/`, licence OFL). Une règle : ce qui se clique a une ombre dure, un cadre épais, et souvent du bleu ou le chevron « › » ; l'information reste à plat, en encre ; le jaune marque ce qui compte le plus (ce que l'État doit, une échéance). Sur l'accueil, un bloc jaune qui félicite (« Tu as donné… ») et dit combien récupérer sur les années encore à déclarer ou à réclamer, avec l'échéance la plus proche, puis une section par année (sa réduction, quoi faire, ses cases) avec une petite fiche cornée par reçu. Maquettes des pistes écartées gardées hors du dépôt.
- **Icône** : provisoire (un « € » blanc sur une case bleue à ombre jaune, en SVG), sans identité visuelle travaillée. Les écrans d'accueil iOS préfèrent une icône PNG (`apple-touch-icon`).
- **Cadrage** : la partie connexion cite encore lien magique, passkeys et Apple ; décision actuelle dans `CLAUDE.md` (mail + mot de passe, Google).
