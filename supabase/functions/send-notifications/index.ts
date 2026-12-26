import { createAdminClient } from '@supabase/server/core'
import { generateVAPIDKeys } from 'web-push'
import { z } from 'zod'
import { refuse } from '../_shared/answers.ts'
import { deliverySchema } from './push-message.ts'
import { type PushKeys, sendPush } from './send-push.ts'

declare const Deno: { env: { get(name: string): string | undefined } }

const keysSchema = z.object({ public: z.string(), private: z.string() })
const roundSchema = z.object({
  keys: keysSchema.nullable(),
  deliveries: z.array(deliverySchema),
})

async function makeKeys(pushKey: string): Promise<PushKeys> {
  const { publicKey, privateKey } = generateVAPIDKeys()
  const { data, error } = await createAdminClient().rpc('save_push_keys', {
    push_key: pushKey,
    public_key: publicKey,
    private_key: privateKey,
  })
  if (error) throw new Error(error.message)
  return keysSchema.parse(data)
}

async function handleSendNotifications(request: Request) {
  const database = createAdminClient()
  const pushKey = request.headers.get('x-push-key') ?? ''
  const { data, error } = await database.rpc('begin_push', { push_key: pushKey })
  if (error?.code === '42501') return refuse(401, 'refused')
  if (error) return refuse(500, 'unavailable')

  const { keys, deliveries } = roundSchema.parse(data)
  const usedKeys = keys ?? (await makeKeys(pushKey))
  const sender = (Deno.env.get('SUPABASE_URL') ?? '').replace(/^http:/, 'https:')
  const results = await Promise.allSettled(
    deliveries.map((delivery) => sendPush(delivery, usedKeys, sender)),
  )

  const idsOf = (outcome: string) =>
    deliveries
      .filter((_, place) => {
        const result = results[place]
        return result?.status === 'fulfilled' && result.value === outcome
      })
      .map(({ id }) => id)
  const sent = idsOf('sent')
  const gone = idsOf('gone')
  if (deliveries.length > 0) {
    await database.rpc('finish_push', {
      push_key: pushKey,
      sent_ids: sent,
      gone_ids: gone,
    })
  }

  const problems = results.flatMap((result) =>
    result.status === 'rejected' ? [String(result.reason)] : [],
  )
  for (const message of new Set(problems)) {
    await database.rpc('record_error', { message, screen: 'send-notifications' })
  }
  return Response.json({ sent: sent.length, gone: gone.length, failed: problems.length })
}

export default { fetch: handleSendNotifications }
