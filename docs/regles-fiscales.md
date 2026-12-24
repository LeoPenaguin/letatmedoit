# Règles fiscales

Ce document dit d'où viennent les chiffres de l'appli et comment les mettre à jour. Les règles elles-mêmes vivent dans `packages/core/src/tax/rules/`, un fichier par année de don, chaque valeur avec sa source, le jour où elle a été relue et son état (`confirmed` ou `provisional`).

Principes, rappelés ici parce que le code en dépend :

- Un reçu garde un **type de don**, jamais une case ni un taux : la même case change de sens d'une année à l'autre (7UQ en 2025 puis en 2026).
- Une année sans fichier de règles n'emprunte jamais celles d'une autre : l'appli affiche « règles à mettre à jour ».
- Le total de chaque case est arrondi à l'euro, une seule fois ; la réduction est calculée à partir de ces totaux.
- Un don dont le cas n'est pas encore géré (organisme européen d'aide aux victimes de violences domestiques, reports sur cinq ans) est gardé, et l'appli dit qu'elle ne sait pas encore le calculer.

## Mettre à jour les règles d'une année

1. Ouvre une issue avec le modèle « Mettre à jour les règles fiscales de AAAA ».
2. Rouvre chaque source officielle et recopie la valeur. Ce que tu n'as pas pu relire reste `provisional`, avec une note qui dit pourquoi.
3. Une nouvelle année ajoute un fichier `AAAA.ts` et l'inscrit dans `rules/index.ts`. Une année passée ne change que pour corriger une erreur prouvée : augmente alors son champ `version`.
4. Ajoute au moins un exemple officiel en test (BOFiP ou brochure pratique) et les cas nouveaux de l'année, calculés à la main depuis la source.
5. Mets à jour le tableau ci-dessous, puis lance `pnpm test`.

## Calendrier de l'année

| Quand                      | Quoi                                                                    | Pour quelle année de dons                                 |
| -------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------- |
| Décembre                   | Loi de finances votée, puis promulguée                                  | Dons de l'année suivante, parfois de l'année en cours     |
| Janvier à mars             | Simulateur officiel de l'année, BOFiP mis à jour                        | Dons de l'année passée                                    |
| Avril                      | Formulaires 2042 et 2042 RICI, notice, brochure pratique, dates limites | Dons de l'année passée : passer ses règles en `confirmed` |
| Mai, début juin            | Déclaration en ligne, trois dates selon les départements                | Dons de l'année passée                                    |
| Fin juillet à fin novembre | Correction en ligne                                                     | Dons de l'année passée                                    |
| 31 décembre                | Fin du délai de réclamation                                             | Dons d'il y a trois ans                                   |

## Encore provisoire

- **Dons de 2026** : tout vient du simulateur officiel de 2027. Le formulaire et la brochure sortent au printemps 2027. En particulier : le plafond de 2 000 € est-il commun aux cases 7UD et 7VA, comme les années précédentes ?
- **Date limite de déclaration des dons de 2026** : pas encore annoncée. En attendant, l'appli dit « à déclarer » pendant toute l'année 2027.
- **Article 200 du CGI sur Légifrance** (S7) : la page n'a pas pu être relue (accès refusé aux outils). Les valeurs de 2025 viennent de la brochure pratique 2026 et du BOFiP, qui citent la loi.
- **Hôtel de ville de Limoges** (dons du 23 octobre 2026 au 30 avril 2027) : loi pas encore promulguée, case inconnue. Pas dans les règles.

Pas calculé : le plafond de 7 500 € par personne pour les partis (l'appli applique les 15 000 € par foyer), les 4 600 € par élection pour un candidat, la tolérance des petites contreparties.

## Relevé des règles, par année

Dons des particuliers, en France, pour l'impôt sur le revenu (article 200 du CGI). Relevé du 24 décembre 2026. Les codes entre crochets renvoient aux sources, à la fin.

### 1. Ce qui vaut pour toutes les années

- **66 %** : cas général. Dans la limite de 20 % du revenu imposable du foyer. L'excédent se reporte sur 5 ans, le plus ancien d'abord. [S1]
- **75 %** : repas gratuits, aide au logement ou soins gratuits à des personnes en difficulté. Plafond selon l'année. Au-delà, 66 %, automatiquement : on écrit la somme totale dans la case 75 %. [S1, S2]
- **C'est une réduction, pas un crédit d'impôt** : elle ne dépasse jamais l'impôt dû et n'est pas remboursée au-delà. [S1, § 90]
- **Date du don** : chèque, jour de remise ou de réception du courrier ; virement, prélèvement et carte, jour où l'argent arrive sur le compte de l'association. [S3, § 20 et 30] En pratique : la date écrite sur le reçu.
- **Partis politiques** : 66 %, case 7UH, au plus 7 500 € par personne et 15 000 € par foyer. Ce qui dépasse 15 000 € n'est pas reportable. Pas d'espèces. [S2, S4]
- **Candidats aux élections** : case 7UF, 4 600 € au plus par élection. [S2]
- **Organisme européen** (UE et certains pays de l'EEE, agréé en France) : cases à part, 7VA pour le 75 %, 7VC pour le 66 %. [S2, S4]

### 2. Tableau par année du don

|                                                | 2023                                               | 2024                                   | 2025                                                                                            | 2026 (provisoire)                                  |
| ---------------------------------------------- | -------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Se déclare au printemps                        | 2024                                               | 2025                                   | 2026                                                                                            | 2027                                               |
| 66 %, cas général                              | 7UF                                                | 7UF                                    | 7UF                                                                                             | 7UF                                                |
| 75 %, personnes en difficulté                  | 7UD, plafond 1 000 €                               | 7UD, plafond 1 000 €                   | 7UD jusqu'au 13 octobre, plafond 1 000 € ; 7UQ dès le 14 octobre ; 2 000 € en tout pour l'année | 7UD, plafond 2 000 €                               |
| Victimes de violences domestiques              | **75 %**, 7UD                                      | **66 %**, 7UF                          | 66 %, 7UF jusqu'au 14 février ; puis 75 %, avec la ligne du dessus                              | 75 %, 7UD, plafond partagé avec la ligne du dessus |
| Patrimoine religieux                           | 75 %, 7UJ, 1 000 €, du 15 septembre au 31 décembre | 75 %, 7UJ, 1 000 €                     | 75 %, 7UJ, 1 000 €                                                                              | fini : 66 %                                        |
| Mayotte (cyclone Chido)                        | aucun                                              | 75 %, 7UO, 2 000 €, dès le 14 décembre | 75 %, 7UO, 2 000 €, jusqu'au 17 mai                                                             | fini                                               |
| Château de Chambord                            | aucun                                              | aucun                                  | aucun                                                                                           | 75 %, **7UQ**, 1 000 €                             |
| Europe, 75 %                                   | 7VA                                                | 7VA                                    | 7VA jusqu'au 13 octobre, 7VM ensuite                                                            | 7VA                                                |
| Europe, 66 %                                   | 7VC                                                | 7VC                                    | 7VC                                                                                             | 7VC                                                |
| Partis politiques                              | 7UH                                                | 7UH                                    | 7UH                                                                                             | 7UH                                                |
| Reports, cases 7XS, 7XT, 7XU, 7XW, 7XY         | dons 2018 à 2022                                   | dons 2019 à 2023                       | dons 2020 à 2024                                                                                | dons 2021 à 2025                                   |
| Fin de la déclaration en ligne (dernière zone) | 6 juin 2024                                        | 5 juin 2025                            | 4 juin 2026                                                                                     | pas annoncée                                       |
| Réclamation possible jusqu'au                  | **31 décembre 2026**                               | 31 décembre 2027                       | 31 décembre 2028                                                                                | 31 décembre 2029                                   |
| Sources                                        | S5, S8                                             | S6, S9                                 | S2, S4, S7                                                                                      | S10, S11                                           |

Remarques :

- **7UQ change de sens** : aide aux personnes en difficulté en 2025, Chambord en 2026. Une case n'est jamais un type de don.
- **2026** : les cases viennent du simulateur officiel. Le formulaire papier sort au printemps 2027 : à confirmer à ce moment-là.
- Les dates de réclamation supposent un impôt mis en recouvrement l'année de la déclaration, le cas normal. En cas de déclaration très tardive, c'est la date écrite sur l'avis qui compte. [S12]
- Dons de 2022 : délai passé depuis le 31 décembre 2025.

### 3. Dons de 2027 : voté, mais pas encore promulgué

Au 24 décembre 2026, la loi de finances pour 2027 est adoptée (18 décembre) et examinée par le Conseil constitutionnel (affaire 2026-919 DC). [S13]

- **Cas général inchangé** : 66 %, et 75 % jusqu'à 2 000 €, déjà inscrits dans le code.
- **Ajouté, sous réserve de promulgation** : hôtel de ville de Limoges, 75 % dans la limite de 1 000 €, dons au Trésor public ou à la Fondation du patrimoine du 23 octobre 2026 au 30 avril 2027. Il touche donc **aussi les dons de 2026**. Case inconnue. [S14, texte provisoire]
- **Pas retenu**, selon une source non officielle : la transformation en crédit d'impôt, et le 75 % après une catastrophe naturelle, votés en octobre par les députés. [S15] Une lecture du texte provisoire n'en trouve pas trace, à confirmer sur le texte publié au Journal officiel.
- Cases et dates : connues au printemps 2028.

### 4. Trouver le bon taux

Le modèle officiel de reçu cite l'article 200, mais **n'écrit pas le taux**. [S16] La case cochée par l'organisme aide, sans suffire.

1. Le reçu dit « 75 % » ou « article 200, 1 ter » : 75 %.
2. La case « organisme fournissant gratuitement une aide alimentaire ou des soins… » est **cochée** : proposer 75 %, à confirmer.
3. Sinon, poser une question : « Que fait surtout cette association ? »
   - donne des repas, aide à se loger ou soigne gratuitement des personnes en difficulté ;
   - accompagne gratuitement des victimes de violences domestiques ;
   - c'est un parti politique ;
   - autre chose ;
   - je ne sais pas.
4. « Je ne sais pas » : compter 66 % (prudent), marquer « à confirmer », et proposer ce message à envoyer à l'association :

> Bonjour, j'ai fait un don de [montant] le [date], reçu n° [numéro]. Ouvre-t-il droit à la réduction d'impôt de 75 % (article 200, 1 ter du code général des impôts) ou de 66 % ? Merci !

Critère officiel du 75 % : activité gratuite et principale, présumée si plus de la moitié des dons y est consacrée. [S1, § 50 et 55] Seule l'association peut le savoir.

Pas un don ouvrant droit : sans reçu fiscal, ou avec une vraie contrepartie. Les petits cadeaux sont tolérés jusqu'au quart du don et 65 € par an. [S11] Un reçu qui coche seulement l'article 978 concerne l'IFI, pas ces cases.

### 5. Justificatifs

- On n'envoie rien avec la déclaration. On garde les reçus et on les montre si les impôts les demandent. [S4]
- Durée : 3 ans après l'année de la déclaration. Dons 2025, déclarés en 2026 : jusqu'au 31 décembre 2028. [S17, § 250]
- En cas de report : l'année du don, les 5 suivantes, puis le délai de contrôle. [S17, § 270] Conseil simple : ne jamais effacer un reçu automatiquement.
- La déclaration en ligne peut demander le nom de chaque organisme et le montant versé. [S17, § 160 et 190, texte de 2012, à confirmer à l'écran] L'appli doit donc fournir cette liste.

### 6. Déclarer, corriger, réclamer

**Déclarer** : déclaration en ligne, étape 3, partie « Charges », cocher « Réductions et crédits d'impôt », puis « Suivant ». On peut aussi taper le numéro de la case dans la recherche. [S18] La **déclaration automatique ignore les dons** : il faut les ajouter. [S19]

**Corriger une année passée** :

| Situation                                                         | Que faire                                                                                                              |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Avant la date limite du printemps                                 | Rouvrir la déclaration en ligne, autant de fois que voulu                                                              |
| Été et automne qui suivent (en 2026, fermé depuis le 30 novembre) | « Accédez à la correction en ligne », pour la dernière déclaration faite en ligne                                      |
| Ensuite, ou déclaration papier                                    | Réclamation : messagerie sécurisée, « Écrire », « Réclamation, contestation », « Impôt sur le revenu », avec les reçus |

Source : S20. Le 24 décembre 2026, 2023, 2024 et 2025 passent donc toutes par une réclamation.

### Sources

- S1 [BOFiP, calcul de la réduction](https://bofip.impots.gouv.fr/bofip/5873-PGP.html/identifiant=BOI-IR-RICI-250-30-20260706), 6 juillet 2026
- S2 [Brochure pratique 2026, dons](https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/13-RICI_2042_237a256.pdf), revenus 2025
- S3 [BOFiP, versements](https://bofip.impots.gouv.fr/bofip/5868-PGP.html/identifiant=BOI-IR-RICI-250-20-20120912), 12 septembre 2012
- S4 [impots.gouv.fr, que puis-je déduire](https://www.impots.gouv.fr/particulier/questions/jai-fait-des-dons-une-association-que-puis-je-deduire), 3 juillet 2026
- S5 [Brochure pratique 2024, dons](https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2024/pdf_som/13-RICI_2042_231a249.pdf), revenus 2023
- S6 [Brochure pratique 2025, dons](https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2025/pdf_som/13-RICI_2042_227a246.pdf), revenus 2024
- S7 [Article 200 du CGI](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000049641751), version du 21 février 2026
- S8 [Notice 2024, calendrier](https://www.impots.gouv.fr/sites/default/files/formulaires/2042/2024/2042_4757.pdf)
- S9 [Notice 2025, calendrier](https://www.impots.gouv.fr/sites/default/files/formulaires/2042/2025/2042_5104.pdf)
- S10 [Simulateur officiel 2027, aide](https://simulateur-ir-ifi.impots.gouv.fr/calcul_impot/2027/aides/reductions.htm), dépenses payées en 2026, lu le 24 décembre 2026
- S11 [service-public.gouv.fr, dons](https://www.service-public.gouv.fr/particuliers/vosdroits/F426), 15 avril 2026
- S12 [impots.gouv.fr, délais de réclamation](https://www.impots.gouv.fr/particulier/delais-de-reclamation), 26 février 2026
- S13 [Dossier législatif du budget 2027](https://www.assemblee-nationale.fr/dyn/17/dossiers/PLF_2027), lu le 24 décembre 2026
- S14 [Texte adopté n° 413, version provisoire](https://www.assemblee-nationale.fr/dyn/17/textes/l17t0413_texte-adopte-provisoire.pdf), 18 décembre 2026
- S15 [baissemonimpot.fr, budget 2027](https://baissemonimpot.fr/plf-2027), non officiel ; votes d'octobre : [nosparlementaires.fr](https://nosparlementaires.fr/actualites/dons-associations-reduction-impot-budget-2027-rn-abstention), non officiel
- S16 [Modèle de reçu 2041-RD](https://www.impots.gouv.fr/sites/default/files/formulaires/2041-rd/2023/2041-rd_4298.pdf), Cerfa 11580*05
- S17 [BOFiP, justificatifs](https://bofip.impots.gouv.fr/bofip/5874-PGP.html/identifiant=BOI-IR-RICI-250-40-20120912), 12 septembre 2012
- S18 [Réponse des impôts à un usager](https://www.plus.transformation.gouv.fr/experiences/6018316_declaration-dons), 29 avril 2025
- S19 [impots.gouv.fr, déclaration automatique](https://www.impots.gouv.fr/particulier/questions/quest-ce-que-la-declaration-automatique-suis-je-eligible), 22 juillet 2026
- S20 [impots.gouv.fr, modifier sa déclaration](https://www.impots.gouv.fr/particulier/questions/jusqua-quelle-date-puis-je-modifier-ma-declaration-de-revenus), 9 juillet 2026
