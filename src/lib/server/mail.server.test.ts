import { expect, test } from 'vitest'
import { sendMail } from './mail.ts'

// Mailpit, the mail catcher of compose.yaml, lists what it received.
const MAILPIT_API = 'http://localhost:8025/api/v1'

test('sends a mail through the SMTP server', async () => {
  const to = `${crypto.randomUUID()}@example.org`
  await sendMail({ to, subject: 'Confirme ton adresse', text: 'Bonjour' })
  const response = await fetch(`${MAILPIT_API}/search?query=${encodeURIComponent(`to:${to}`)}`)
  const { messages } = (await response.json()) as { messages: { Subject: string; From: { Address: string } }[] }
  expect(messages).toMatchObject([
    { Subject: 'Confirme ton adresse', From: { Address: 'bonjour@letatmedoit.localhost' } },
  ])
})
