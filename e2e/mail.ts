import { expect } from '@playwright/test'

export const PASSWORD = 'un mot de passe solide'

// Mailpit, the mail catcher of compose.yaml, keeps every mail sent by the dev server.
const MAILPIT_API = 'http://localhost:8025/api/v1'

export async function linkInLastMailTo(to: string) {
  let link = ''
  await expect(async () => {
    const search = await fetch(`${MAILPIT_API}/search?query=${encodeURIComponent(`to:${to}`)}`)
    const { messages } = (await search.json()) as { messages: { ID: string }[] }
    const message = await fetch(`${MAILPIT_API}/message/${messages[0].ID}`)
    const { Text } = (await message.json()) as { Text: string }
    link = /http:\/\/\S+/u.exec(Text)?.[0] ?? ''
    expect(link).not.toBe('')
  }).toPass()
  return link
}
