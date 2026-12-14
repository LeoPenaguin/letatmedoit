// The unlocked account key, kept in memory for this visit only: the secret code is asked again at each launch.
let accountKey: Uint8Array | undefined

export const getAccountKey = () => accountKey

export function setAccountKey(key: Uint8Array | undefined) {
  accountKey = key
}
