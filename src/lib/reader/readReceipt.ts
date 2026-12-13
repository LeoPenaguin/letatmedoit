// Reads a receipt file on the device: nothing is sent anywhere.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { PDFDocumentProxy, TextItem } from 'pdfjs-dist/types/src/display/api'
import { parseReceipt, type ReadFields } from './parseReceipt.ts'
import { recognizeText } from './recognizeText.ts'

// A receipt fits on a page or two: further pages are not read.
const MAX_PAGES = 3
// A scan is rendered at 3 × 72 dpi for text recognition: enough for small print, light on memory.
const SCAN_SCALE = 3

async function pdfText(bytes: ArrayBuffer): Promise<string> {
  // Loaded on first use: pdf.js is heavy and not needed until a PDF is dropped.
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  // A copy: pdf.js hands the buffer to its worker, which would empty the caller's one.
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) })
  const pdf = await task.promise
  try {
    let text = ''
    for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, MAX_PAGES); pageNumber++) {
      const content = await (await pdf.getPage(pageNumber)).getTextContent()
      // Only text items come back: marked content is left out unless asked for.
      const items = content.items.filter((item): item is TextItem => 'str' in item)
      text += items.map((item) => (item.hasEOL ? `${item.str}\n` : item.str)).join('')
    }
    return text.trim() ? text : await recognizeText(await renderFirstPage(pdf))
  } finally {
    await task.destroy()
  }
}

// ponytail: a scanned receipt is read on its first page only; read more pages if multi-page scans show up.
async function renderFirstPage(pdf: PDFDocumentProxy) {
  const page = await pdf.getPage(1)
  const viewport = page.getViewport({ scale: SCAN_SCALE })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  await page.render({ canvas, viewport }).promise
  return canvas
}

// Undefined for a file that is neither a PDF nor a picture.
export async function readReceipt(file: File): Promise<ReadFields | undefined> {
  if (file.type.startsWith('image/')) return parseReceipt(await recognizeText(file))
  if (file.type !== 'application/pdf') return undefined
  return parseReceipt(await pdfText(await file.arrayBuffer()))
}
