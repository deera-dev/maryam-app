import { createAdminClient } from '@supabase/server/core'
import { clientAddress, giveUp, refuse } from './answers.ts'

type Credentials = { username: string; password: string }

export async function checkCredentials(
  request: Request,
  screen: string,
  { username, password }: Credentials,
) {
  const attempt = { username, ip_address: clientAddress(request) }
  const database = createAdminClient()

  const { data: account, error: lookupError } = await database
    .rpc('begin_sign_in', attempt)
    .single<{ allowed: boolean; email: string | null }>()
  if (lookupError) return { refusal: await giveUp(screen, lookupError) }
  if (!account.allowed) return { refusal: refuse(429, 'too_many_attempts') }
  if (!account.email) return { refusal: refuse(401, 'invalid_credentials') }

  const { auth } = createAdminClient({
    supabaseOptions: {
      global: { headers: { 'sb-forwarded-for': attempt.ip_address } },
    },
  })
  const { data, error } = await auth.signInWithPassword({
    email: account.email,
    password,
  })

  if (error?.status === 429) return { refusal: refuse(429, 'too_many_attempts') }
  if (error && (error.status ?? 500) >= 500) {
    return { refusal: await giveUp(screen, error) }
  }
  if (error) return { refusal: refuse(401, 'invalid_credentials') }

  await database.rpc('finish_sign_in', attempt)
  return { auth, session: data.session }
}

export function giveSession(session: { access_token: string; refresh_token: string }) {
  return Response.json({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  })
}
