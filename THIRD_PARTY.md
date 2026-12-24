# Composants embarqués

L'appli embarque tout ce dont elle a besoin pour lire tes reçus sans réseau. Voici ces composants et leurs licences.

| Composant                                                                              | Rôle                                                                                      | Licence           |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------- |
| [Tauri](https://tauri.app)                                                             | La fenêtre de l'appli, l'accès aux fichiers, l'ouverture des liens, le choix d'un dossier | MIT ou Apache-2.0 |
| [Svelte](https://svelte.dev) et [SvelteKit](https://svelte.dev/docs/kit)               | L'interface                                                                               | MIT               |
| [PDF.js](https://mozilla.github.io/pdf.js/)                                            | Le texte des reçus PDF                                                                    | Apache-2.0        |
| [Tesseract.js](https://github.com/naptha/tesseract.js) et son cœur WebAssembly         | La lecture des photos et des scans                                                        | Apache-2.0        |
| [Modèle français de Tesseract](https://github.com/tesseract-ocr/tessdata_best) (`fra`) | La reconnaissance du texte en français                                                    | Apache-2.0        |
| Icônes de l'appli                                                                      | Icônes provisoires fournies par Tauri, en attendant les nôtres                            | MIT ou Apache-2.0 |

Cette liste s'allonge à chaque composant embarqué : police, icônes, composants d'interface.
