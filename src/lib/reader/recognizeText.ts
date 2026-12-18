// Text recognition (OCR) for photos and scans, with Tesseract.js. Every file it needs is served by our own server:
// no CDN, nothing leaves the device. The heavy parts (worker, core, model) are only fetched on first use.
import coreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'
import workerUrl from 'tesseract.js/dist/worker.min.js?url'
import { createWorker, OEM, type ImageLike } from 'tesseract.js'

// The worker loads the core with importScripts, which needs full URLs.
const absolute = (url: string) => new URL(url, location.href).href

// Every picture is read by the same worker, one after the other: loading the model is the slow part.
export async function recognizeText(images: ImageLike[]): Promise<string> {
  const worker = await createWorker('fra', OEM.LSTM_ONLY, {
    langPath: absolute('/tesseract'), // static/tesseract/fra.traineddata.gz
    workerPath: absolute(workerUrl),
    corePath: absolute(coreUrl),
    workerBlobURL: false,
    cacheMethod: 'none', // the service worker already keeps these files for offline use
    // Without it, Tesseract.js also throws a failed read outside the promise; the promise rejection is enough.
    errorHandler: () => undefined,
  })
  try {
    let text = ''
    for (const image of images) {
      // rotateAuto straightens a slightly tilted photo.
      const { data } = await worker.recognize(image, { rotateAuto: true })
      text += `${data.text}\n`
    }
    return text
  } finally {
    await worker.terminate()
  }
}
