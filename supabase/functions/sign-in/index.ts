import { withSupabase } from '@supabase/server'
import { createAdminClient } from '@supabase/server/core'
import { z } from 'zod'

const credentialsSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
})

function refuse(status: number, error: string) {
  return Response.json({ error }, { status })
}

function clientAddress({ headers }: Request) {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return headers.get('cf-connecting-ip') || forwarded || 'unknown'
}

type Failure = { message: string; code?: string | undefined }

async function giveUp({ code, message }: Failure) {
  await createAdminClient().rpc('record_error', {
    message: `${code}: ${message}`,
    screen: 'sign-in',
  })
  return refuse(500, 'unavailable')
}

async function handleSignIn(request: Request) {
  if (request.method !== 'POST') return refuse(405, 'invalid_request')

  const credentials = credentialsSchema.safeParse(await request.json().catch(() => null))
  if (!credentials.success) return refuse(400, 'invalid_request')

  const { username, password } = credentials.data
  const attempt = { username, ip_address: clientAddress(request) }
  const database = createAdminClient()

  const { data: account, error: lookupError } = await database
    .rpc('begin_sign_in', attempt)
    .single<{ allowed: boolean; email: string | null }>()
  if (lookupError) return giveUp(lookupError)
  if (!account.allowed) return refuse(429, 'too_many_attempts')
  if (!account.email) return refuse(401, 'invalid_credentials')

  const auth = createAdminClient({
    supabaseOptions: {
      global: { headers: { 'sb-forwarded-for': attempt.ip_address } },
    },
  }).auth
  const { data, error } = await auth.signInWithPassword({
    email: account.email,
    password,
  })

  if (error?.code === 'email_not_confirmed') return refuse(403, 'email_not_confirmed')
  if (error?.status === 429) return refuse(429, 'too_many_attempts')
  if (error && (error.status ?? 500) >= 500) return giveUp(error)
  if (error) return refuse(401, 'invalid_credentials')

  await database.rpc('finish_sign_in', attempt)
  return Response.json({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  })
}

export default {
  fetch: withSupabase({ auth: 'publishable' }, handleSignIn),
}
