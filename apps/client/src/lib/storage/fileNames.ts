import type { StoredReceipt } from './receiptRecords.ts'

const MAX_LENGTH = 120
const SAME_FORMAT: Partial<Record<string, string[]>> = { jpg: ['jpeg'], heic: ['heif'], tiff: ['tif'], tif: ['tiff'] }

// A name every system takes, Windows included: the same folder can be opened from another one.
export const safeName = (text: string) => {
  const name = text
    .normalize('NFC')
    .replaceAll(/[\p{Cc}/\\:*?"<>|]/gu, '-')
    .replaceAll(/^[.\s]+|[.\s]+$/gu, '')
  return /^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/iu.test(name) ? `_${name}` : name
}

// The person's own name for the file, or « 2025-03-12 Croix-Rouge.pdf » when it was not kept. The extension always
// says what the content is.
export function keptName({ originalName, originalExtension = '', fields }: StoredReceipt) {
  const name = safeName(originalName ?? `${fields.date ?? ''} ${fields.organization ?? ''}`) || 'reçu'
  const extension = /\.([^.]+)$/u.exec(name)?.[1].toLowerCase() ?? ''
  const fits = extension === originalExtension || SAME_FORMAT[originalExtension]?.includes(extension)
  const [stem, end] = fits
    ? [name.slice(0, -extension.length - 1), name.slice(-extension.length)]
    : [name, originalExtension]
  return { stem: stem.slice(0, MAX_LENGTH).trim(), extension: end }
}
