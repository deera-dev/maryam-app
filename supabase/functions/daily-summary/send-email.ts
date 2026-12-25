type Email = { subject: string; text: string }
type EmailSettings = { key: string; to: string }

const sender = 'Ringkasan aplikasi <onboarding@resend.dev>'

export async function sendEmail({ key, to }: EmailSettings, { subject, text }: Email) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: sender, to: [to], subject, text }),
  })
  if (!response.ok) throw new Error(`Email service answered ${response.status}`)
}
