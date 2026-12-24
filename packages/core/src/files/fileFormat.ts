// What a file is, from its first bytes: a name or an extension can lie, and screenshots often have none.
export type FileFormat = { kind: 'pdf' | 'image'; extension: string }

const SIGNATURES: { bytes: (number | undefined)[]; offset?: number; format: FileFormat }[] = [
  { bytes: [0x25, 0x50, 0x44, 0x46, 0x2d], format: { kind: 'pdf', extension: 'pdf' } }, // %PDF-
  { bytes: [0xff, 0xd8, 0xff], format: { kind: 'image', extension: 'jpg' } },
  { bytes: [0x89, 0x50, 0x4e, 0x47], format: { kind: 'image', extension: 'png' } },
  { bytes: [0x47, 0x49, 0x46, 0x38], format: { kind: 'image', extension: 'gif' } }, // GIF8
  { bytes: [0x49, 0x49, 0x2a, 0x00], format: { kind: 'image', extension: 'tiff' } },
  { bytes: [0x4d, 0x4d, 0x00, 0x2a], format: { kind: 'image', extension: 'tiff' } },
  // RIFF....WEBP: the four bytes of the size are skipped.
  {
    bytes: [0x52, 0x49, 0x46, 0x46, ...Array<undefined>(4), 0x57, 0x45, 0x42, 0x50],
    format: { kind: 'image', extension: 'webp' },
  },
  // ....ftypheic, the photos of an iPhone.
  { bytes: [0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69], offset: 4, format: { kind: 'image', extension: 'heic' } },
]

// Undefined for a file that is neither a PDF nor a picture.
export function fileFormat(bytes: Uint8Array): FileFormat | undefined {
  return SIGNATURES.find(({ bytes: signature, offset = 0 }) =>
    signature.every((byte, index) => byte === undefined || bytes[offset + index] === byte),
  )?.format
}
