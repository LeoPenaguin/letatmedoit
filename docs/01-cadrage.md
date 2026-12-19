# Plateforme de reçus de dons : cadrage

Dec 13, 2026 · @Leo

## Le problème et la cible

Beaucoup de gens qui donnent à des associations ne récupèrent pas leur réduction d'impôt, ou la récupèrent mal. Les reçus fiscaux se perdent dans les mails, et impots.gouv fait peur : on pense que c'est compliqué, alors on laisse tomber.

Le site sert à deux choses : garder ses reçus au même endroit toute l'année, puis savoir exactement quoi déclarer, où, et en combien de temps. Il s'adresse uniquement aux particuliers (pas aux entreprises ni aux associations), en particulier ceux qui donnent de temps en temps sans être à l'aise avec l'administration fiscale.

Le besoin de départ est personnel : l'outil doit d'abord servir à son créateur, qui a ce problème lui-même.

### Outils existants

L'idée existe déjà en France : La Bonne Cause fait presque la même chose. Le projet doit donc se distinguer sur des points concrets, pas sur le concept.

| Outil                                                                    | Ce qu'il fait                                                                                                                          | Limites constatées                                                                                                              |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| [La Bonne Cause](https://labonnecause.fr/application/)                   | Centralise les dons, stocke les reçus, montre le coût réel de chaque don, indique les cases à remplir, permet de donner depuis l'appli | Guide case par case payant (2 € par an) ; pas de lecture automatique des reçus ni de rattrapage des années précédentes annoncés |
| [Hopus](https://hopus.co/blog/telecharger-application-hopus-dons-mobile) | Historique des dons et reçus PDF, mais seulement pour les dons faits via sa plateforme                                                 | Ne centralise pas les dons faits ailleurs                                                                                       |
| Applis américaines (DeducThis, Deductly, Donations Tracker…)             | Suivi des dons avec photo des reçus, récap annuel                                                                                      | Règles fiscales des États-Unis, inutilisables en France                                                                         |

**Ce qui distingue ce projet** : entièrement gratuit et open source, lecture automatique des reçus, chiffrement de bout en bout, rattrapage des années précédentes avec date limite, interface minimaliste.

Recherche faite le 13 décembre 2026, non exhaustive.

## Principes

**Minimalisme radical.** Une interface où l'on comprend tout au premier coup d'œil. Un écran = une action. Pas de menu à explorer, pas de jargon fiscal sans traduction.

**Transparence totale.** Code open source, pas de pub, pas de revente de données, pas de frais cachés. Le site dit ce qu'il coûte et ce qu'il reçoit.

**Gratuit pour tout le monde.** Aucune fonction réservée aux donateurs. Le don est libre, à hauteur des moyens de chacun.

**Faire gagner de l'argent, pas du temps d'écran.** Le meilleur usage, c'est quelques minutes par an : déposer un reçu, puis recopier deux chiffres au printemps.

**Une appli de gauche, et qui le dit.** Elle met en avant des causes de gauche (antifascisme, paix, lutte contre la faim, contre le racisme, l'antisémitisme et toutes les discriminations…), en tags qui entourent la barre du site en haut de l'accueil, sur toute la largeur (`src/lib/components/CausesWall.svelte`). Elle ne veut pas servir à financer des organisations d'extrême droite ou de droite : la manière de l'éviter reste à décider (voir « Questions ouvertes »).

**Trouvable, sans rien exposer.** Seul l'accueil est référencé (description, Open Graph, données structurées, texte lisible sans JavaScript dans `src/app.html`) ; les écrans d'une personne (compte, reçus, années, export) sont exclus des moteurs de recherche par `static/robots.txt`.

## Parcours utilisateur

1. **Je me connecte**, par le moyen de mon choix.
2. **Je dépose un reçu** : photo, PDF ou capture d'écran. Le site lit l'organisme, le montant, la date et le type de don, je vérifie et je valide.
3. **Je vois mon récap** : total donné cette année, réduction estimée, dons des années précédentes encore rattrapables.
4. **J'ajoute un rappel** à mon calendrier en un bouton, avec le lien vers le site.
5. **Le jour venu**, j'ouvre le site : « mets X € en case 7UF et Y € en case 7UD », avec le pas-à-pas illustré sur impots.gouv.
6. **C'est fini.** L'État me rembourse.

## Fonctionnalités V1

La V1 couvre tout le parcours, du dépôt du reçu au remboursement. Un seul site web, installable sur téléphone (PWA).

| Fonction                | Ce qu'elle fait                                                                     | Note                                                                     |
| ----------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Dépôt de reçus          | Photo, PDF ou capture, depuis le téléphone ou l'ordinateur ; plusieurs d'un coup    | Un fichier = un brouillon à vérifier ; appareil photo sur mobile         |
| Lecture automatique     | Extrait organisme, montant, date et type (66 % ou 75 %) des PDF et des images       | Toujours validé par l'utilisateur ; saisie manuelle si la lecture échoue |
| Récap de l'année        | Total donné, réduction estimée, reste avant les plafonds                            | L'écran principal, lisible en 3 secondes                                 |
| Calculs                 | Répartition 66 % / 75 %, plafonds, montant à recopier par case                      | Règles fiscales versionnées par année                                    |
| Dons rattrapables       | Repère les dons d'années déjà déclarées et affiche la date limite pour les réclamer | Avec un compte à rebours                                                 |
| Rappels calendrier      | Bouton qui génère un fichier .ics avec le lien du site                              | Mi-décembre (derniers dons) et début avril (déclaration)                 |
| Tutoriel de déclaration | Pas-à-pas illustré sur impots.gouv, avec les montants de l'utilisateur déjà remplis | Une version pour la déclaration, une pour la réclamation                 |
| Export                  | Tous ses reçus en .zip, plus un récap PDF                                           | Utile en cas de contrôle ou pour partir                                  |

**La lecture automatique se fait sur l'appareil**, dans le navigateur (extraction du texte des PDF, reconnaissance de texte sur les images). C'est la seule façon de la rendre compatible avec le chiffrement de bout en bout : le serveur ne voit jamais les reçus en clair.

### Moteur de lecture

Le moteur de lecture est au cœur de la V1 : c'est lui qui transforme « déposer un fichier » en « savoir quoi déclarer ». Il doit être fiable sur les vrais reçus, pas seulement sur des exemples propres.

- **Entrées** : PDF générés (HelloAsso, sites d'associations), PDF scannés, photos prises au téléphone, captures d'écran de mails.
- **Champs extraits** : organisme, montant, date du don, numéro d'ordre du reçu, article du CGI cité.
- **Détection du taux** : un reçu qui cite l'article 200 du CGI va en 66 % ; s'il cite l'article 200-1 ter, c'est le taux de 75 %.
- **Deux étapes** : extraction directe du texte quand le PDF en contient (y compris les champs d'un formulaire PDF rempli, et en remettant le texte dans l'ordre de la page), reconnaissance de texte sur l'image sinon, ou quand le texte du PDF ne donne rien.
- **Pas de format national** : chaque organisme met en page son reçu comme il veut (le Cerfa 11580 n'est qu'un modèle) et choisit son numéro d'ordre, unique et chronologique. Chaque champ est cherché par ses libellés courants, puis par des indices plus faibles.
- **Contrôle humain** : chaque champ affiche son niveau de confiance ; l'utilisateur valide ou corrige en un geste.
- **Doublons** : le même reçu déposé deux fois est repéré.
- **Jeu de test** : une collection de vrais reçus anonymisés pour mesurer la fiabilité avant le lancement.

### Liste des reçus, classée par année

L'utilisateur peut déposer des reçus fiscaux de n'importe quelle année. La liste est découpée par année du don, la plus récente en haut. Chaque année affiche son total, la réduction correspondante et un statut qui dit clairement s'il est encore temps de demander l'argent.

Le site ne peut pas savoir seul si une année a été déclarée : il pose la question une fois par année (« As-tu déclaré ces dons ? »), et le statut en découle.

| Statut             | Quand (dons de l'année N)                | Ce que le site affiche                                                                                             |
| ------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| En cours           | Pendant l'année N                        | « Dons à déclarer au printemps N+1 »                                                                               |
| À déclarer         | Période de déclaration, au printemps N+1 | Les montants à recopier par case, et le tutoriel                                                                   |
| Déclaré            | L'utilisateur a confirmé                 | Rien à faire, reçus conservés en cas de contrôle                                                                   |
| Encore rattrapable | Non déclaré, jusqu'au 31 décembre N+3    | « Tu peux encore récupérer X €, tu as jusqu'au 31 décembre N+3 », avec compte à rebours et tutoriel de réclamation |
| Trop tard          | Non déclaré, après le 31 décembre N+3    | « Le délai est dépassé pour cette année », reçus gardés en archive                                                 |

Pour un don non déclaré, le tutoriel choisit la bonne voie : correction en ligne si on est entre août et novembre de l'année N+1 (ses dates changent chaque année : du 29 juillet au 30 novembre en 2026), réclamation par la messagerie sécurisée sinon.

Exemple au 13 décembre 2026 : les dons de 2023 sont encore rattrapables jusqu'au 31 décembre 2026, ceux de 2022 sont trop tard.

## Comptes, données et sécurité

Les reçus révèlent parfois des opinions politiques ou une religion (dons à un parti, à un culte) : le RGPD les classe en données sensibles. Le site les chiffre donc de bout en bout.

- **Chiffrement de bout en bout** : les fichiers et les montants sont chiffrés sur l'appareil avant l'envoi. Le serveur ne stocke que des données illisibles. Message affichable : « même moi, je ne peux pas lire tes reçus », vérifiable dans le code.
- **Clé de secours** à la création du compte, à noter ou imprimer. Sans elle, un mot de passe perdu = des données perdues.
- **Plusieurs moyens de connexion** : lien magique par mail, passkey, et éventuellement connexion Google ou Apple. La clé de chiffrement reste séparée de la connexion.
- **Mode sans compte** : tout reste sur l'appareil, pour ceux qui ne veulent rien confier.
- **Hébergement en Europe**, idéalement en France (Scaleway, OVH, Clever Cloud).
- **Minimisation** : on ne stocke que ce qui sert au calcul et le reçu lui-même.

## Règles fiscales à intégrer

Règles en vigueur pour les dons faits en 2026, déclarés au printemps 2027. Elles changent souvent : le moteur de calcul doit les stocker par année.

| Règle                                                  | Valeur                                                                              | Case |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------- | ---- |
| Dons aux organismes d'intérêt général                  | Réduction de 66 %, dans la limite de 20 % du revenu imposable                       | 7UF  |
| Dons aux organismes d'aide aux personnes en difficulté | Réduction de 75 % jusqu'à 2 000 € de dons, 66 % au-delà                             | 7UD  |
| Année prise en compte                                  | Dons versés du 1er janvier au 31 décembre                                           |      |
| Versement                                              | Avance de 60 % mi-janvier (sur les dons de l'année précédente), solde l'été suivant |      |
| Justificatifs                                          | Pas envoyés aux impôts, à conserver en cas de contrôle                              |      |

**Rattrapage des années précédentes.** Une réclamation est possible jusqu'au 31 décembre de la 2e année qui suit la mise en recouvrement. Exemple : les dons de 2023 se réclament jusqu'au 31 décembre 2026. La correction en ligne n'est ouverte que l'été et l'automne (du 29 juillet au 30 novembre en 2026) et pour la dernière déclaration ; sinon, réclamation par la messagerie sécurisée d'impots.gouv.

**Les numéros de cases changent selon les années.** Par exemple, les dons à 75 % faits après le 14 octobre 2025 passaient en case 7UQ, et les dons aux organismes d'aide aux victimes de violences domestiques ont leur propre case (7UH). Le site doit vérifier ces cases chaque année.

**À afficher clairement** : les dons faits au site lui-même ne donnent pas droit à réduction d'impôt, tant qu'il n'y a pas d'association reconnue d'intérêt général.

Sources : [economie.gouv.fr, prélèvement à la source et dons](https://economie.gouv.fr/particuliers/prelevement-a-la-source-reductions-fiscales-dons-associations) · [BOFiP, réduction d'impôt pour dons](https://bofip.impots.gouv.fr/bofip/5873-PGP.html) · [impots.gouv.fr, délais de réclamation](https://www.impots.gouv.fr/particulier/delais-de-reclamation) · [impots.gouv.fr, modifier sa déclaration](https://www.impots.gouv.fr/particulier/questions/jusqua-quelle-date-puis-je-modifier-ma-declaration-de-revenus)

## Modèle de financement

Le site vit de dons libres, sans aucune contrepartie.

- **Un appel au bon moment**, pas de pop-up répété : une fois par an, sur l'écran du récap. Exemple : « Tu vas récupérer 132 €. Ce site est fait bénévolement : si tu veux m'en laisser 2, ça m'aide à continuer. »
- **Une page « Où va l'argent »** : coûts mensuels réels (hébergement, stockage, sauvegardes), dons reçus, usage. Mise à jour une ou deux fois par an.
- **Une page « Ce que le site sait de toi »** : rien de lisible, avec le lien vers le code.
- **Outil de collecte** : Liberapay (association à but non lucratif, sans commission) ; Ko-fi en alternative.
- **Licence** : AGPL, pour que toute reprise du code en service en ligne reste ouverte.
- **Mention obligatoire** à côté du bouton : ce don ne donne pas droit à réduction d'impôt.

## Hors V1 et communication

### Hors V1

- Transfert des reçus par mail vers une adresse dédiée
- Applis iOS et Android dans les stores (Capacitor)
- Espace où les associations publient leurs appels aux dons
- Association loi 1901 reconnue d'intérêt général, pour délivrer des reçus

### Communication : un compte Instagram, dès maintenant

Le compte informe sur les difficultés de financement des associations (coupes de subventions, appels urgents). Il construit une audience avant le lancement, et ce contenu pourra rejoindre le site plus tard.

- Chaque post s'appuie sur des faits sourcés : quelle collectivité, quel montant, quelle association, lien vers l'article ou le communiqué.
- Chaque post se termine par le même message, pont vers l'outil : « un don de 50 € ne te coûte que 17 € ».

## Stack technique (proposition)

Un seul projet SvelteKit en TypeScript, front et back ensemble, hébergé chez OVH. Le chiffrement de bout en bout rend le serveur léger : il authentifie, stocke des données chiffrées et sert le site. Tout le travail (lecture, calculs, chiffrement) se fait dans le navigateur.

| Couche            | Choix proposé                                                                   | Pourquoi                                                                |
| ----------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Front             | SvelteKit, en PWA                                                               | Déjà utilisé sur deux projets ; installable sur téléphone               |
| Back              | Routes serveur de SvelteKit                                                     | Un seul langage et un seul dépôt, plus simple à faire écrire par Claude |
| Base de données   | PostgreSQL, avec Drizzle                                                        | Comptes, métadonnées chiffrées, statuts par année                       |
| Fichiers          | Stockage objet compatible S3 (OVH Object Storage)                               | Les reçus chiffrés                                                      |
| Connexion         | Better Auth                                                                     | Lien magique, passkeys, connexion Google ou Apple                       |
| Chiffrement       | libsodium dans le navigateur, clé dérivée de la phrase secrète (Argon2id)       | Le serveur ne voit jamais rien en clair                                 |
| Lecture des reçus | pdf.js pour le texte des PDF, Tesseract.js pour les images                      | Tourne sur l'appareil, compatible avec le chiffrement                   |
| Hébergement       | OVH : un VPS avec Docker, base et stockage sauvegardés dans un autre datacenter | Français, peu cher, cohérent avec le positionnement                     |

**Point de vigilance** : la reconnaissance de texte dans le navigateur est moins précise sur les photos abîmées qu'un service serveur. Le jeu de test de vrais reçus dira si c'est suffisant.

## Questions ouvertes

- [ ] Nom du site : piste « L'État me doit » (letatmedoit), disponibilité du domaine à vérifier
- [ ] Concurrence : La Bonne Cause est très proche, à tester en détail pour affiner ce qui nous distingue
- [ ] Moteur de lecture : fiabilité de la reconnaissance de texte sur des photos de reçus réels
- [ ] Stack technique : valider la proposition ci-dessus
- [ ] Statut fiscal des dons reçus en tant que particulier, à vérifier avant d'encaisser
- [ ] Date d'ouverture de la déclaration 2027, pour caler le rappel d'avril
- [ ] Captures d'écran d'impots.gouv à refaire chaque année pour le tutoriel
- [ ] Comment éviter que l'appli serve à financer des organisations de droite : message, liste d'organisations refusées sur l'appareil, ou licence ; aucune ne peut l'empêcher tout à fait (code libre, réduction d'impôt due quoi qu'il arrive)
