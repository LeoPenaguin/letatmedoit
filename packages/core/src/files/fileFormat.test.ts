import { expect, test } from 'vitest'
import { fileFormat } from './fileFormat.ts'

const encoder = new TextEncoder()
const bytes = (...values: (number | string)[]) =>
  new Uint8Array(values.flatMap((value) => (typeof value === 'string' ? [...encoder.encode(value)] : [value])))

test.each([
  ['a PDF', bytes('%PDF-1.7'), 'pdf', 'pdf'],
  ['a JPEG photo', bytes(0xff, 0xd8, 0xff, 0xe0), 'image', 'jpg'],
  ['a PNG screenshot', bytes(0x89, 'PNG', 0x0d), 'image', 'png'],
  ['a GIF', bytes('GIF89a'), 'image', 'gif'],
  ['a TIFF scan', bytes('II', 0x2a, 0x00), 'image', 'tiff'],
  ['a big-endian TIFF', bytes('MM', 0x00, 0x2a), 'image', 'tiff'],
  ['a WebP', bytes('RIFF', 1, 2, 3, 4, 'WEBPVP8'), 'image', 'webp'],
  ['an iPhone photo', bytes(0, 0, 0, 0x18, 'ftypheic'), 'image', 'heic'],
  ['an iPhone burst photo', bytes(0, 0, 0, 0x18, 'ftypheix'), 'image', 'heic'],
  ['a HEIF photo', bytes(0, 0, 0, 0x18, 'ftypmif1'), 'image', 'heic'],
  ['a HEIF sequence', bytes(0, 0, 0, 0x18, 'ftypmsf1'), 'image', 'heic'],
  ['a HEVC photo', bytes(0, 0, 0, 0x18, 'ftyphevc'), 'image', 'heic'],
])('recognizes %s by its content', (_case, content, kind, extension) => {
  expect(fileFormat(content)).toEqual({ kind, extension })
})

test.each([
  ['a text file', bytes('Reçu fiscal')],
  ['an empty file', bytes()],
  ['a ZIP archive', bytes('PK', 3, 4)],
])('refuses %s', (_case, content) => {
  expect(fileFormat(content)).toBeUndefined()
})
