type Email = { subject: string; text: string }
type EmailSettings = { key: string; from: string; to: string }

export async function sendEmail(
  { key, from, to }: EmailSettings,
  { subject, text }: Email,
) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, text }),
  })
  if (!response.ok) throw new Error(`Email service answered ${response.status}`)
}
