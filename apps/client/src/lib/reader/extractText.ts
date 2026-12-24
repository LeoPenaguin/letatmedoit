// Reads the text of a receipt on the Mac: nothing is sent anywhere. pdf.js for the text of a PDF, Tesseract.js for a
// picture. Every file they need is packed in the app.
// The legacy build brings its own copies of recent JavaScript features: the app does not need the latest Safari.
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import type { TextItem } from 'pdfjs-dist/types/src/display/api'
import coreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'
import tesseractWorkerUrl from 'tesseract.js/dist/worker.min.js?url'
import { createWorker, OEM, type ImageLike } from 'tesseract.js'

// A receipt fits on a page or two: further pages are not read.
const MAX_PAGES = 3

export async function pdfText(bytes: ArrayBuffer): Promise<string> {
  // Loaded on first use: pdf.js is heavy and not needed until a PDF comes in.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
  // A copy: pdf.js hands the buffer to its worker, which would empty the caller's one.
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) })
  const pdf = await task.promise
  try {
    let text = ''
    for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, MAX_PAGES); pageNumber++) {
      const content = await (await pdf.getPage(pageNumber)).getTextContent()
      text += `${content.items
        .filter((item): item is TextItem => 'str' in item)
        .map((item) => item.str)
        .join(' ')}\n`
    }
    return text
  } finally {
    await task.destroy()
  }
}

// The worker loads the core with importScripts, which needs full URLs.
const absolute = (url: string) => new URL(url, location.href).href

// Every picture is read by the same worker, one after the other: loading the model is the slow part.
export async function recognizeText(images: ImageLike[]): Promise<string> {
  const worker = await createWorker('fra', OEM.LSTM_ONLY, {
    langPath: absolute('/tesseract'), // static/tesseract/fra.traineddata.gz
    workerPath: absolute(tesseractWorkerUrl),
    corePath: absolute(coreUrl),
    workerBlobURL: false,
    cacheMethod: 'none', // packed in the app: nothing to keep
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
