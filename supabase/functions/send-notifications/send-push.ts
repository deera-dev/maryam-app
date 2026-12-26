import { generateRequestDetails } from 'web-push'
import { type Delivery, writePushMessage } from './push-message.ts'

export type PushKeys = { public: string; private: string }

const secondsToLive = 12 * 60 * 60
const patience = 10_000
const goneAnswers = [404, 410]

export async function sendPush(delivery: Delivery, keys: PushKeys, sender: string) {
  const { endpoint, public_key, auth_secret } = delivery
  const { headers, body } = generateRequestDetails(
    { endpoint, keys: { p256dh: public_key, auth: auth_secret } },
    JSON.stringify(writePushMessage(delivery)),
    {
      TTL: secondsToLive,
      urgency: 'high',
      vapidDetails: { subject: sender, publicKey: keys.public, privateKey: keys.private },
    },
  )
  const sentHeaders = new Headers(
    Object.entries(headers).map(([name, value]): [string, string] => [
      name,
      String(value),
    ]),
  )
  sentHeaders.delete('content-length')

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: sentHeaders,
    body: new Uint8Array(body),
    signal: AbortSignal.timeout(patience),
  })
  await response.body?.cancel()
  if (goneAnswers.includes(response.status)) return 'gone'
  if (!response.ok) throw new Error(`Push service answered ${response.status}`)
  return 'sent'
}
