import { type SupabaseContext, withSupabase } from '@supabase/server'
import { createAdminClient } from '@supabase/server/core'
import { z } from 'zod'
import { giveUp, refuse } from '../_shared/answers.ts'
import { checkCredentials, giveSession } from '../_shared/credentials.ts'
import { isEasyPassword } from '../_shared/easy-password.ts'
import { passwordSchema } from '../_shared/login.ts'

const requestSchema = z.object({
  current_password: z.string().min(1).max(200),
  password: passwordSchema,
})

const refusals = ['same_password', 'weak_password']

async function handleChangePassword(request: Request, { supabase }: SupabaseContext) {
  if (request.method !== 'POST') return refuse(405, 'invalid_request')

  const wanted = requestSchema.safeParse(await request.json().catch(() => null))
  if (!wanted.success) return refuse(400, 'invalid_request')
  const { current_password, password } = wanted.data

  const { data: account, error: accountError } = await supabase
    .rpc('my_account')
    .maybeSingle<{ username: string }>()
  if (accountError) return giveUp('change-password', accountError)
  if (!account) return refuse(403, 'not_allowed')
  if (isEasyPassword(password, account.username)) return refuse(400, 'weak_password')

  const checked = await checkCredentials(request, 'change-password', {
    username: account.username,
    password: current_password,
  })
  if (checked.refusal) return checked.refusal

  const { data, error } = await checked.auth.updateUser({ password, current_password })
  if (error?.code && refusals.includes(error.code)) return refuse(400, error.code)
  if (error) return giveUp('change-password', error)

  const { error: finishError } = await createAdminClient().rpc('finish_password_change', {
    user_id: data.user.id,
  })
  if (finishError) return giveUp('change-password', finishError)
  return giveSession(checked.session)
}

export default {
  fetch: withSupabase({ auth: 'user' }, handleChangePassword),
}
