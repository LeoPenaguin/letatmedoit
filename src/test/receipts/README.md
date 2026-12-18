# Reçus de test

Reçus **fictifs** : organismes, donateur, adresses et numéros sont inventés. Aucun vrai reçu ne doit être ajouté ici sans être anonymisé (nom, adresse, numéro de reçu).

| Fichier                          | Cas                                                                                                                         |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `cerfa-general-interest.pdf`     | Cerfa 11580, intérêt général (66 %)                                                                                         |
| `cerfa-persons-in-need.pdf`      | Cerfa 11580, aide aux personnes en difficulté (75 %, article 200-1 ter)                                                     |
| `online-platform.pdf`            | Reçu d'une plateforme de dons en ligne, montant à quatre chiffres, date en lettres                                          |
| `not-a-receipt.pdf`              | Document qui n'est pas un reçu : rien à lire                                                                                |
| `scanned-general-interest.pdf`   | Scan sans texte de `cerfa-general-interest.pdf` : lu par reconnaissance de texte                                            |
| `screenshot-persons-in-need.png` | Capture d'écran de `cerfa-persons-in-need.pdf`                                                                              |
| `software-overlay.pdf`           | Cerfa rempli par un logiciel : tous les libellés, puis toutes les valeurs, posées à côté ou en dessous ; date en cases      |
| `cerfa-form-fields.pdf`          | Formulaire PDF rempli : les valeurs sont dans les champs, pas dans le texte de la page ; case « 200 du CGI » cochée         |
| `annual-summary.pdf`             | Reçu récapitulatif annuel sans libellés : « La Fondation … certifie avoir reçu », période du 1er janvier au 31 décembre     |
| `photo-tilted.jpg`               | Photo de travers (4°) de `online-platform.pdf` : la fin de la ligne qui cite l'article 200 se perd, le type reste à choisir |

Chaque PDF texte est généré depuis le `.txt` du même nom, sur macOS :

```sh
cupsfilter -m application/pdf cerfa-general-interest.txt > cerfa-general-interest.pdf
```

Les trois reçus mis en page (`software-overlay.pdf`, `cerfa-form-fields.pdf`, `annual-summary.pdf`) sont dessinés avec [ReportLab](https://docs.reportlab.com/) (`pip install reportlab`), qui place chaque texte et chaque champ à des coordonnées précises, comme le logiciel d'une association.

Les images et le scan sont tirés des PDF à 150 dpi (`pdftoppm` vient de poppler : `brew install poppler`) :

```sh
pdftoppm -r 150 -png -singlefile cerfa-persons-in-need.pdf screenshot-persons-in-need
pdftoppm -r 150 -jpeg -singlefile online-platform.pdf flat && sips -r 4 flat.jpg --out photo-tilted.jpg
pdftoppm -r 150 -png -singlefile cerfa-general-interest.pdf scan && sips -s format pdf scan.png --out scanned-general-interest.pdf
```
