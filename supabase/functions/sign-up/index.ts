import { withSupabase } from '@supabase/server'
import { createAdminClient } from '@supabase/server/core'
import { z } from 'zod'
import { clientAddress, giveUp, refuse } from '../_shared/answers.ts'
import { isEasyPassword } from '../_shared/easy-password.ts'
import { createLogin, passwordSchema, usernameSchema } from '../_shared/login.ts'

const requestSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  brand_subdomain: z.string().min(1).max(63),
})

const refusals: Record<string, [number, string]> = {
  too_many_attempts: [429, 'too_many_sign_ups'],
  unknown_brand: [400, 'invalid_request'],
  username_taken: [409, 'username_taken'],
}

async function handleSignUp(request: Request) {
  if (request.method !== 'POST') return refuse(405, 'invalid_request')

  const wanted = requestSchema.safeParse(await request.json().catch(() => null))
  if (!wanted.success) return refuse(400, 'invalid_request')

  const { password, ...person } = wanted.data
  if (isEasyPassword(password, person.username)) return refuse(400, 'weak_password')
  const database = createAdminClient()

  const { data: answer, error: checkError } = await database.rpc('begin_sign_up', {
    ...person,
    ip_address: clientAddress(request),
  })
  if (checkError) return giveUp('sign-up', checkError)
  const refusal = refusals[answer]
  if (refusal) return refuse(...refusal)

  const login = await createLogin(password)
  if (login.error?.code === 'weak_password') return refuse(400, 'weak_password')
  if (login.error) return giveUp('sign-up', login.error)

  const { error } = await database.rpc('add_pending_staff', {
    ...person,
    user_id: login.id,
  })
  if (error) {
    await login.undo()
    return error.code === '23505'
      ? refuse(409, 'username_taken')
      : giveUp('sign-up', error)
  }
  return Response.json({}, { status: 201 })
}

export default {
  fetch: withSupabase({ auth: 'publishable' }, handleSignUp),
}
