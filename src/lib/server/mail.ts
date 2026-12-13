// Sends the account mails (address check, forgotten password) over SMTP: Mailpit locally, Brevo in production.
import { MAIL_FROM, SMTP_URL } from '$app/env/private'
import { createTransport } from 'nodemailer'

// A fixed name to greet the SMTP server: looking up the machine's own name can take seconds.
const transport = createTransport({ url: SMTP_URL, name: 'letatmedoit' })

export type Mail = { to: string; subject: string; text: string }

export async function sendMail({ to, subject, text }: Mail) {
  await transport.sendMail({ from: MAIL_FROM, to, subject, text })
}
