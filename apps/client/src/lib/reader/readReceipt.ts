// Reads a receipt on the Mac: nothing is sent anywhere. pdf.js for the text of a PDF, Tesseract.js for a
// picture. Every file they need is packed in the app.
// The legacy build brings its own copies of recent JavaScript features: the app does not need the latest Safari.
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import type { PDFPageProxy, TextItem } from 'pdfjs-dist/types/src/display/api'
import type { PageViewport } from 'pdfjs-dist/types/src/display/page_viewport'
import coreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'
import tesseractWorkerUrl from 'tesseract.js/dist/worker.min.js?url'
import { createWorker, OEM, type ImageLike } from 'tesseract.js'
import type { FileFormat } from '@letatmedoit/core/files/fileFormat.ts'
import { parseReceipts, readFirst, readSomething, type ReadFields } from '@letatmedoit/core/parsing/parseReceipt.ts'
import { layoutLines, type PlacedText } from '@letatmedoit/core/parsing/textLayout.ts'

// A receipt, even a long summary of a year's gifts, fits in a few pages: further pages are not read.
const MAX_PAGES = 10
// A scan is rendered at 3 × 72 dpi for text recognition: enough for small print, light on memory.
const SCAN_SCALE = 3

// A field of a PDF form, as pdf.js describes it: a filled Cerfa keeps its values there, not in the page text.
type FormField = { fieldType?: string; fieldValue?: unknown; checkBox?: boolean; exportValue?: unknown; rect: number[] }

function placeText(item: TextItem, viewport: PageViewport): PlacedText {
  const [, , skewX = 0, scaleY = 0, left = 0, baseline = 0] = item.transform as number[]
  const [x = 0, y = 0] = viewport.convertToViewportPoint(left, baseline) as number[]
  const height = Math.hypot(skewX, scaleY) * viewport.scale
  return { text: item.str, x, y: y - height, width: item.width * viewport.scale, height }
}

// The value a person typed or ticked in a field: « X » for a ticked box, like a cross on paper.
function fieldText(field: FormField) {
  if (field.checkBox) return field.fieldValue === field.exportValue ? 'X' : ''
  // A list offers several values at once; a button holds none.
  return [field.fieldValue]
    .flat()
    .filter((value) => typeof value === 'string')
    .join(' ')
}

function placeField(field: FormField, viewport: PageViewport): PlacedText {
  const [left = 0, bottom = 0, right = 0, top = 0] = field.rect
  const [x1 = 0, y1 = 0] = viewport.convertToViewportPoint(left, bottom) as number[]
  const [x2 = 0, y2 = 0] = viewport.convertToViewportPoint(right, top) as number[]
  return {
    text: fieldText(field),
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
  }
}

async function pageText(page: PDFPageProxy) {
  const viewport = page.getViewport({ scale: 1 })
  const content = await page.getTextContent()
  const items = content.items.filter((item): item is TextItem => 'str' in item)
  const fields = ((await page.getAnnotations()) as FormField[]).filter((annotation) => annotation.fieldType)
  return layoutLines([
    ...items.map((item) => placeText(item, viewport)),
    ...fields.map((field) => placeField(field, viewport)),
  ])
}

async function renderPage(page: PDFPageProxy) {
  const viewport = page.getViewport({ scale: SCAN_SCALE })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  await page.render({ canvas, viewport }).promise
  return canvas
}

async function openPdf(bytes: Uint8Array) {
  // Loaded on first use: pdf.js is heavy and not needed until a PDF comes in.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
  // A copy: pdf.js hands the buffer to its worker, which would empty the caller's one.
  return pdfjs.getDocument({ data: bytes.slice() })
}

// The first page as a picture, to show the receipt beside its fields.
export async function previewPdf(bytes: Uint8Array): Promise<Blob | null> {
  const task = await openPdf(bytes)
  try {
    const canvas = await renderPage(await (await task.promise).getPage(1))
    return await new Promise((done) => {
      canvas.toBlob(done)
    })
  } finally {
    await task.destroy()
  }
}

type Recognize = (images: ImageLike[]) => Promise<string>

// The picture turned by quarters, clockwise: a photo taken sideways reads once it is upright.
function turned(image: HTMLCanvasElement | ImageBitmap, quarters: number) {
  const canvas = document.createElement('canvas')
  const sideways = quarters % 2 === 1
  canvas.width = sideways ? image.height : image.width
  canvas.height = sideways ? image.width : image.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('le dessin des images est indisponible')
  context.translate(canvas.width / 2, canvas.height / 2)
  context.rotate((quarters * Math.PI) / 2)
  context.drawImage(image, -image.width / 2, -image.height / 2)
  return canvas
}

// Upright first; each other quarter turn only if nothing was read yet.
const readTurned = async (images: (HTMLCanvasElement | ImageBitmap)[], recognize: Recognize) =>
  readFirst([0, 1, 2, 3].map((quarters) => async () => recognize(images.map((image) => turned(image, quarters)))))

async function readPdf(bytes: Uint8Array, recognize: Recognize): Promise<ReadFields[]> {
  const task = await openPdf(bytes)
  const pdf = await task.promise
  try {
    const numbers = Array.from({ length: Math.min(pdf.numPages, MAX_PAGES) }, (_, index) => index + 1)
    const pages = await Promise.all(numbers.map(async (number) => pdf.getPage(number)))
    const read = parseReceipts((await Promise.all(pages.map(pageText))).join('\n'))
    if (read.some(readSomething)) return read
    // No text, or text that says nothing (a scan with a stamped header, letters drawn as shapes): read the picture.
    return await readTurned(await Promise.all(pages.map(renderPage)), recognize)
  } finally {
    await task.destroy()
  }
}

// The worker loads the core with importScripts, which needs full URLs.
const absolute = (url: string) => new URL(url, location.href).href

// One worker for every picture of a file, one after the other: loading the model is the slow part.
async function withRecognizer<T>(use: (recognize: Recognize) => Promise<T>): Promise<T> {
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
    return await use(async (images) => {
      let text = ''
      for (const image of images) {
        // rotateAuto straightens a slightly tilted photo.
        const { data } = await worker.recognize(image, { rotateAuto: true })
        text += `${data.text}\n`
      }
      return text
    })
  } finally {
    await worker.terminate()
  }
}

// One result per gift: a summary receipt gives several. Throws when an engine breaks: that is a failure to tell,
// not a receipt with nothing written on it.
export async function readReceipt(bytes: Uint8Array, format: FileFormat): Promise<ReadFields[]> {
  return withRecognizer(async (recognize) => {
    if (format.kind === 'pdf') return readPdf(bytes, recognize)
    // Decoded by the Mac itself, which reads HEIC photos too; Tesseract.js alone does not.
    return readTurned([await createImageBitmap(new Blob([bytes.slice()]))], recognize)
  })
}
