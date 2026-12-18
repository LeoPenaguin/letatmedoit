// Reads a receipt file on the device: nothing is sent anywhere.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { PDFDocumentProxy, PDFPageProxy, TextItem } from 'pdfjs-dist/types/src/display/api'
import type { PageViewport } from 'pdfjs-dist/types/src/display/page_viewport'
import { parseReceipt, readSomething, type ReadFields } from './parseReceipt.ts'
import { recognizeText } from './recognizeText.ts'
import { layoutLines, type PlacedText } from './textLayout.ts'

// A receipt fits on a page or two: further pages are not read.
const MAX_PAGES = 3
// A scan is rendered at 3 × 72 dpi for text recognition: enough for small print, light on memory.
const SCAN_SCALE = 3

// A field of a PDF form, as pdf.js describes it: a filled Cerfa keeps its values there, not in the page text.
type FormField = {
  fieldType?: string
  fieldValue?: unknown
  checkBox?: boolean
  exportValue?: unknown
  rect: number[]
}

function placeText(item: TextItem, viewport: PageViewport): PlacedText {
  const [, , skewX, scaleY, left, baseline] = item.transform as number[]
  const [x, y] = viewport.convertToViewportPoint(left, baseline) as [number, number]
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
  const [x1, y1] = viewport.convertToViewportPoint(field.rect[0], field.rect[1]) as [number, number]
  const [x2, y2] = viewport.convertToViewportPoint(field.rect[2], field.rect[3]) as [number, number]
  const [x, y] = [Math.min(x1, x2), Math.min(y1, y2)]
  return { text: fieldText(field), x, y, width: Math.abs(x2 - x1), height: Math.abs(y2 - y1) }
}

async function pageText(page: PDFPageProxy) {
  const viewport = page.getViewport({ scale: 1 })
  const content = await page.getTextContent()
  // Only text items come back: marked content is left out unless asked for.
  const items = content.items.filter((item): item is TextItem => 'str' in item)
  const fields = ((await page.getAnnotations()) as FormField[]).filter((annotation) => annotation.fieldType)
  return layoutLines([
    ...items.map((item) => placeText(item, viewport)),
    ...fields.map((field) => placeField(field, viewport)),
  ])
}

const pageNumbers = (pdf: PDFDocumentProxy) =>
  Array.from({ length: Math.min(pdf.numPages, MAX_PAGES) }, (_, index) => index + 1)

async function renderPage(page: PDFPageProxy) {
  const viewport = page.getViewport({ scale: SCAN_SCALE })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  await page.render({ canvas, viewport }).promise
  return canvas
}

async function readPdf(bytes: ArrayBuffer): Promise<ReadFields> {
  // Loaded on first use: pdf.js is heavy and not needed until a PDF is dropped.
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  // A copy: pdf.js hands the buffer to its worker, which would empty the caller's one.
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) })
  const pdf = await task.promise
  try {
    const pages = await Promise.all(pageNumbers(pdf).map((pageNumber) => pdf.getPage(pageNumber)))
    const fields = parseReceipt((await Promise.all(pages.map(pageText))).join('\n'))
    if (readSomething(fields)) return fields
    // No text, or text that says nothing (a scan with a stamped header, letters drawn as shapes): read the picture.
    const pictures = await Promise.all(pages.map(renderPage))
    return parseReceipt(await recognizeText(pictures))
  } finally {
    await task.destroy()
  }
}

// Undefined for a file that is neither a PDF nor a picture.
export async function readReceipt(file: File): Promise<ReadFields | undefined> {
  if (file.type.startsWith('image/')) return parseReceipt(await recognizeText([file]))
  if (file.type !== 'application/pdf') return undefined
  return readPdf(await file.arrayBuffer())
}
