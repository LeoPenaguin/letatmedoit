# Modèle de reconnaissance de texte

`fra.traineddata.gz` : modèle français de Tesseract (LSTM, version `4.0.0_best_int`), copié du paquet npm `@tesseract.js-data/fra` 1.0.0, lui-même tiré de [tesseract-ocr/tessdata_best](https://github.com/tesseract-ocr/tessdata_best) (licence Apache 2.0).

Servi par notre serveur pour que la lecture des photos ne passe par aucun CDN. Tesseract.js le charge depuis `/tesseract/` (voir `src/lib/reader/recognizeText.ts`).
