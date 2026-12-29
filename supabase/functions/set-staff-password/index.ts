import { type SupabaseContext, withSupabase } from '@supabase/server'
import { createAdminClient } from '@supabase/server/core'
import { z } from 'zod'
import { giveUp, refuse } from '../_shared/answers.ts'
import { isEasyPassword } from '../_shared/easy-password.ts'
import { passwordSchema } from '../_shared/login.ts'

const requestSchema = z.object({ staff_id: z.uuid(), password: passwordSchema })

async function handleSetPassword(request: Request, { supabase }: SupabaseContext) {
  if (request.method !== 'POST') return refuse(405, 'invalid_request')

  const wanted = requestSchema.safeParse(await request.json().catch(() => null))
  if (!wanted.success) return refuse(400, 'invalid_request')
  const { staff_id, password } = wanted.data
  if (isEasyPassword(password)) return refuse(400, 'weak_password')

  const { data: loginId, error } = await supabase.rpc('reset_staff_password', {
    staff_id,
  })
  if (error?.code === '42501') return refuse(403, 'not_allowed')
  if (error) return giveUp('set-staff-password', error)

  const database = createAdminClient()
  const { error: changeError } = await database.auth.admin.updateUserById(loginId, {
    password,
  })
  if (changeError?.code === 'weak_password') return refuse(400, 'weak_password')
  if (changeError) return giveUp('set-staff-password', changeError)

  const { error: endError } = await database.rpc('end_password_requests', {
    user_id: loginId,
  })
  if (endError) await giveUp('set-staff-password', endError)
  return Response.json({})
}

export default {
  fetch: withSupabase({ auth: 'user' }, handleSetPassword),
}
