import { type SupabaseContext, withSupabase } from '@supabase/server'
import { z } from 'zod'
import { giveUp, refuse } from '../_shared/answers.ts'
import { signText } from './signature.ts'

declare const Deno: { env: { get(name: string): string | undefined } }

const requestSchema = z.discriminatedUnion('step', [
  z.object({ step: z.literal('certificate') }),
  z.object({ step: z.literal('sign'), data: z.string().min(1).max(20_000) }),
])

async function handleSignPrint(request: Request, { supabase }: SupabaseContext) {
  if (request.method !== 'POST') return refuse(405, 'invalid_request')

  const wanted = requestSchema.safeParse(await request.json().catch(() => null))
  if (!wanted.success) return refuse(400, 'invalid_request')

  const certificate = Deno.env.get('QZ_CERTIFICATE')
  const privateKey = Deno.env.get('QZ_PRIVATE_KEY')
  if (wanted.data.step === 'certificate') {
    return Response.json({ certificate: privateKey ? (certificate ?? null) : null })
  }

  const { data: brands, error } = await supabase.rpc('my_brands')
  if (error) return giveUp('sign-print', error)
  if (brands.length === 0) return refuse(403, 'not_allowed')
  if (!privateKey) return refuse(503, 'unavailable')
  return Response.json({ signature: await signText(privateKey, wanted.data.data) })
}

export default {
  fetch: withSupabase({ auth: 'user' }, handleSignPrint),
}
