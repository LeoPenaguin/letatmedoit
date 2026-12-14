// The secret code protects the receipts against anyone reading the server: long enough to resist guessing offline.
export const SECRET_CODE_MIN_LENGTH = 12

export const SECRET_CODE_HINT = `${String(SECRET_CODE_MIN_LENGTH)} caractères au moins. Une petite phrase marche bien, différente de ton mot de passe.`

// A French message when the chosen code cannot be kept, or an empty string.
export function secretCodeError(code: string, confirmation: string) {
  if (code.length < SECRET_CODE_MIN_LENGTH)
    return `Ton code secret doit faire ${String(SECRET_CODE_MIN_LENGTH)} caractères au moins.`
  if (code !== confirmation) return 'Les deux codes ne sont pas identiques.'
  return ''
}
