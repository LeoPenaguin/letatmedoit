# Composants embarqués

L'appli embarque tout ce dont elle a besoin pour lire tes reçus sans réseau. Voici ces composants et leurs licences.

| Composant                                                                              | Rôle                                                                                                           | Licence           |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------- |
| [Tauri](https://tauri.app)                                                             | La fenêtre de l'appli, l'accès aux fichiers, l'ouverture des liens, le choix d'un dossier et l'accès qui reste | MIT ou Apache-2.0 |
| [Svelte](https://svelte.dev) et [SvelteKit](https://svelte.dev/docs/kit)               | L'interface                                                                                                    | MIT               |
| [PDF.js](https://mozilla.github.io/pdf.js/)                                            | Le texte des reçus PDF                                                                                         | Apache-2.0        |
| [Tesseract.js](https://github.com/naptha/tesseract.js) et son cœur WebAssembly         | La lecture des photos et des scans                                                                             | Apache-2.0        |
| [Modèle français de Tesseract](https://github.com/tesseract-ocr/tessdata_best) (`fra`) | La reconnaissance du texte en français                                                                         | Apache-2.0        |
| [Figtree](https://github.com/erikdkennedy/figtree)                                     | La police                                                                                                      | OFL-1.1           |
| [Lucide](https://lucide.dev)                                                           | Les petites icônes de l'interface                                                                              | ISC               |
| [shadcn-svelte](https://shadcn-svelte.com) et [Bits UI](https://bits-ui.com)           | Les composants de l'interface                                                                                  | MIT               |
| [Tailwind CSS](https://tailwindcss.com) et tw-animate-css                              | La mise en forme                                                                                               | MIT               |
| [svelte-sonner](https://github.com/wobsoriano/svelte-sonner)                           | Les messages qui confirment un geste                                                                           | MIT               |
| [mode-watcher](https://github.com/svecosystem/mode-watcher)                            | L'apparence claire ou sombre                                                                                   | MIT               |
| Icônes de l'appli                                                                      | Icônes provisoires fournies par Tauri, en attendant les nôtres                                                 | MIT ou Apache-2.0 |

Cette liste s'allonge à chaque composant embarqué.
