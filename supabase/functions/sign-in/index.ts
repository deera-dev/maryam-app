import { withSupabase } from '@supabase/server'
import { z } from 'zod'
import { refuse } from '../_shared/answers.ts'
import { checkCredentials, giveSession } from '../_shared/credentials.ts'

const credentialsSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
})

async function handleSignIn(request: Request) {
  if (request.method !== 'POST') return refuse(405, 'invalid_request')

  const credentials = credentialsSchema.safeParse(await request.json().catch(() => null))
  if (!credentials.success) return refuse(400, 'invalid_request')

  const checked = await checkCredentials(request, 'sign-in', credentials.data)
  return checked.refusal ?? giveSession(checked.session)
}

export default {
  fetch: withSupabase({ auth: 'publishable' }, handleSignIn),
}
