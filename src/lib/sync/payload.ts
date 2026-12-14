// What a synced item holds once decrypted: JSON, the file bytes in Base64. Versioned like the encryption.
import { base64 } from '@scure/base'
import type { Receipt } from '#lib/receipts/store.ts'

const FORMAT_V1 = 1

type ReceiptPayload = Omit<Receipt, 'file'> & { format: number; file?: { name: string; type: string; bytes: string } }

const toBytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value))
const fromBytes = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder().decode(bytes))

export function encodeReceipt({ file, ...receipt }: Receipt) {
  const payload: ReceiptPayload = { ...receipt, format: FORMAT_V1 }
  if (file) payload.file = { ...file, bytes: base64.encode(new Uint8Array(file.bytes)) }
  return toBytes(payload)
}

export function decodeReceipt(bytes: Uint8Array): Receipt {
  const { format, file, ...receipt } = fromBytes(bytes) as ReceiptPayload
  if (format !== FORMAT_V1) throw new Error('Unknown receipt format')
  if (!file) return receipt
  return { ...receipt, file: { ...file, bytes: base64.decode(file.bytes).slice().buffer } }
}

export const encodeYears = (years: number[]) => toBytes({ format: FORMAT_V1, years })
export const decodeYears = (bytes: Uint8Array) => (fromBytes(bytes) as { years: number[] }).years
