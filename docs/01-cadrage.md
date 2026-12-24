# L'État me doit : cadrage

Mis à jour le 24 décembre 2026.

## Le problème et la cible

Beaucoup de gens qui donnent à des associations ne récupèrent pas leur réduction d'impôt, ou la récupèrent mal. Les reçus fiscaux se perdent dans les mails, et impots.gouv fait peur : on pense que c'est compliqué, alors on laisse tomber.

L'appli sert à deux choses : garder ses reçus au même endroit toute l'année, puis savoir exactement quoi déclarer, où, et en combien de temps. Elle s'adresse uniquement aux particuliers (pas aux entreprises ni aux associations), en particulier ceux qui donnent de temps en temps sans être à l'aise avec l'administration fiscale.

Le besoin de départ est personnel : l'outil doit d'abord servir à son créateur, qui a ce problème lui-même.

### Outils existants

L'idée existe déjà en France : La Bonne Cause fait presque la même chose. Le projet doit donc se distinguer sur des points concrets, pas sur le concept.

| Outil                                                                    | Ce qu'il fait                                                                                                                          | Limites constatées                                                                                                              |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| [La Bonne Cause](https://labonnecause.fr/application/)                   | Centralise les dons, stocke les reçus, montre le coût réel de chaque don, indique les cases à remplir, permet de donner depuis l'appli | Guide case par case payant (2 € par an) ; pas de lecture automatique des reçus ni de rattrapage des années précédentes annoncés |
| [Hopus](https://hopus.co/blog/telecharger-application-hopus-dons-mobile) | Historique des dons et reçus PDF, mais seulement pour les dons faits via sa plateforme                                                 | Ne centralise pas les dons faits ailleurs                                                                                       |
| Applis américaines (DeducThis, Deductly, Donations Tracker…)             | Suivi des dons avec photo des reçus, récap annuel                                                                                      | Règles fiscales des États-Unis, inutilisables en France                                                                         |

**Ce qui distingue ce projet** : gratuit et open source, lecture automatique des reçus sur l'appareil, reçus gardés là où la personne le décide, rattrapage des années précédentes avec date limite, interface minimaliste.

Recherche faite le 13 décembre 2026, non exhaustive.

## Le but

Une seule appli lit les reçus de dons, calcule la baisse d'impôt et dit quel montant écrire dans quelle case, comment et pourquoi. Ses règles fiscales restent à jour, pour les années passées comme pour les suivantes. À terme, les reçus sont gardés à l'un de ces trois endroits, au choix de la personne :

- **sur son appareil** : gratuit, sans compte ;
- **sur son propre serveur** (NAS, Raspberry Pi) : synchro gratuite ;
- **chez nous**, sur notre serveur : gratuit jusqu'à une certaine quantité de fichiers, payant au-delà.

### Premier temps

1. Une appli macOS, avec les reçus gardés en local.
2. Le site vitrine : ce que fait l'appli, les trois hébergements, le téléchargement. Il ne contient ni reçus, ni compte.

Serveur, comptes, synchro, paiement, appli web, iOS, Android, Windows et Linux viendront plus tard.

### Décisions déjà prises pour plus tard

- Connexion par e-mail et un seul mot de passe, qui ouvre aussi les reçus, chiffrés avant l'envoi. Le serveur ne reçoit jamais le mot de passe et ne peut rien lire.
- Pas de connexion Google, pas de code secret séparé.
- Mot de passe oublié : un lien par e-mail, puis les appareils renvoient leurs reçus.
- Fiche de récupération facultative.

## Parcours

1. **J'ajoute mes reçus** : photo, PDF ou capture, un ou plusieurs à la fois. L'appli les lit sur l'appareil.
2. **Je vérifie** l'organisme, le montant, la date et le type d'organisme. Si l'appli hésite sur le type, elle pose une seule question simple.
3. **Je vois ce que l'État me doit**, année par année, avec ce qu'il reste à faire et jusqu'à quand.
4. **Le jour venu**, l'appli me dit : « Écris ce montant dans cette case », avec les étapes dans l'ordre et les mots du site des impôts.
5. **Une année oubliée** se réclame avec la bonne démarche selon la date, et un message déjà rédigé.

## Choix en cours

Ces choix sont faciles à changer.

| Sujet                                   | Choix actuel                                                                                                                                                                                                                                                                             |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Navigation                              | Mes dons, Ajouter, Déclarer, Réglages. Sur Mac, une barre latérale où « Ajouter des reçus » est le bouton principal.                                                                                                                                                                     |
| Nom de l'offre sur notre serveur        | « Chez nous »                                                                                                                                                                                                                                                                            |
| Copie dans un dossier visible du Finder | En option, désactivée par défaut.                                                                                                                                                                                                                                                        |
| Mode sombre                             | Oui, il suit le réglage du Mac.                                                                                                                                                                                                                                                          |
| Mise à jour des règles                  | Par une nouvelle version de l'appli.                                                                                                                                                                                                                                                     |
| Type de don inconnu                     | Une seule question, « Que fait surtout cette association ? ». Sans réponse, le taux le plus prudent, signalé « à confirmer ».                                                                                                                                                            |
| Dons rares                              | Toutes les règles sont rangées. L'appli calcule d'abord le cas général, les personnes en difficulté, les violences domestiques, les partis et les organismes européens. Pour les autres et pour les reports sur cinq ans, elle garde le reçu et dit qu'elle ne sait pas encore calculer. |
| Revenu imposable                        | Jamais demandé. La limite de 20 % du revenu imposable n'est pas appliquée : pour de très gros dons, le montant affiché peut être trop haut. L'appli le rappelle sous « L'État te doit » et dans « Pourquoi ? ».                                                                          |

## Principes

**Minimalisme radical.** Une interface où l'on comprend tout au premier coup d'œil. Un écran = une action. Pas de menu à explorer, pas de jargon fiscal sans traduction.

**Transparence totale.** Code open source, pas de pub, pas de revente de données, pas de frais cachés. Le projet dit ce qu'il coûte et ce qu'il reçoit.

**Gratuit pour commencer.** L'appli et la synchro sur son propre serveur sont gratuites. Seule la garde des reçus sur notre serveur pourra devenir payante au-delà d'une certaine quantité de fichiers.

**Faire gagner de l'argent, pas du temps d'écran.** Le meilleur usage, c'est quelques minutes par an : ajouter un reçu, puis recopier deux chiffres au printemps.

**Une appli de gauche, et qui le dit.** Elle met en avant des causes de gauche (antifascisme, paix, lutte contre la faim, contre le racisme, l'antisémitisme et toutes les discriminations…), par des clins d'œil discrets choisis plus tard. Elle ne veut pas servir à financer des organisations d'extrême droite ou de droite : la manière de l'éviter reste à décider (voir « Questions ouvertes »).

**Aucune donnée qui sort.** L'appli lit les reçus sur l'appareil et ne fait aucune requête réseau. La vitrine n'a aucun traceur.

## Modèle de financement

Le projet vit de dons libres, sans aucune contrepartie.

- **Un appel au bon moment**, pas de fenêtre répétée : une fois par an, sur l'écran du récap.
- **Une page « Où va l'argent »** : coûts mensuels réels (hébergement, stockage, sauvegardes), dons reçus, usage. Mise à jour une ou deux fois par an.
- **Outil de collecte** : Liberapay (association à but non lucratif, sans commission) ; Ko-fi en alternative.
- **Licence** : AGPL, pour que toute reprise du code en service en ligne reste ouverte.
- **Mention obligatoire** à côté du bouton : ce don ne donne pas droit à réduction d'impôt.

## Communication : un compte Instagram, dès maintenant

Le compte informe sur les difficultés de financement des associations (coupes de subventions, appels urgents). Il construit une audience avant le lancement, et ce contenu pourra rejoindre la vitrine plus tard.

- Chaque post s'appuie sur des faits sourcés : quelle collectivité, quel montant, quelle association, lien vers l'article ou le communiqué.
- Chaque post se termine par le même message, pont vers l'outil : « un don de 50 € ne te coûte que 17 € ».

## Questions ouvertes

- [ ] Nom : piste « L'État me doit » (letatmedoit), disponibilité du domaine à vérifier
- [ ] Concurrence : La Bonne Cause est très proche, à tester en détail pour affiner ce qui nous distingue
- [ ] Moteur de lecture : fiabilité de la reconnaissance de texte sur des photos de reçus réels
- [ ] Statut fiscal des dons reçus en tant que particulier, à vérifier avant d'encaisser
- [ ] Comment éviter que l'appli serve à financer des organisations de droite : message, liste d'organisations refusées sur l'appareil, ou licence ; aucune ne peut l'empêcher tout à fait (code libre, réduction d'impôt due quoi qu'il arrive)
