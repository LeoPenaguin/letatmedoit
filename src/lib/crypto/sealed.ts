// Encrypts data with the account key: the only form in which a receipt leaves the device. The format is versioned so
// that what is written today stays readable.
import sodium from 'libsodium-wrappers-sumo'

// Version 1: [1][nonce, 24 bytes][crypto_secretbox: XSalsa20-Poly1305, authenticated].
const FORMAT_V1 = 1

// Wrong key, altered data or unknown format. The message never holds any data or key.
export class UnreadableDataError extends Error {
  override name = 'UnreadableDataError'
}

export async function seal(key: Uint8Array, data: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  await sodium.ready
  const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES)
  const ciphertext = sodium.crypto_secretbox_easy(data, nonce, key)
  const sealed = new Uint8Array(1 + nonce.length + ciphertext.length)
  sealed.set([FORMAT_V1])
  sealed.set(nonce, 1)
  sealed.set(ciphertext, 1 + nonce.length)
  return sealed
}

export async function open(key: Uint8Array, sealed: Uint8Array): Promise<Uint8Array> {
  await sodium.ready
  if (sealed[0] !== FORMAT_V1) throw new UnreadableDataError('Unknown format version')
  const nonceEnd = 1 + sodium.crypto_secretbox_NONCEBYTES
  try {
    return sodium.crypto_secretbox_open_easy(sealed.subarray(nonceEnd), sealed.subarray(1, nonceEnd), key)
  } catch {
    throw new UnreadableDataError('Wrong key or altered data')
  }
}
