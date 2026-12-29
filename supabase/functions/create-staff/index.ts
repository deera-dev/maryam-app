import { type SupabaseContext, withSupabase } from '@supabase/server'
import { z } from 'zod'
import { giveUp, refuse } from '../_shared/answers.ts'
import { isEasyPassword } from '../_shared/easy-password.ts'
import { createLogin, passwordSchema, usernameSchema } from '../_shared/login.ts'

const requestSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  brand_id: z.uuid(),
  roles: z.array(z.string()).min(1),
  location_ids: z.array(z.uuid()).default([]),
  permissions: z.array(z.string()).nullable().default(null),
})

const refusals: Record<string, [number, string]> = {
  '23505': [409, 'username_taken'],
  '42501': [403, 'not_allowed'],
  '22P02': [400, 'invalid_request'],
  '23503': [400, 'invalid_request'],
}

async function handleCreateStaff(request: Request, { supabase }: SupabaseContext) {
  if (request.method !== 'POST') return refuse(405, 'invalid_request')

  const wanted = requestSchema.safeParse(await request.json().catch(() => null))
  if (!wanted.success) return refuse(400, 'invalid_request')
  const { password, ...person } = wanted.data

  const { data: ownBrand, error: brandError } = await supabase
    .rpc('my_brands')
    .eq('id', person.brand_id)
    .eq('is_owner', true)
    .maybeSingle()
  if (brandError) return giveUp('create-staff', brandError)
  if (!ownBrand) return refuse(403, 'not_allowed')
  if (isEasyPassword(password, person.username)) return refuse(400, 'weak_password')

  const login = await createLogin(password)
  if (login.error?.code === 'weak_password') return refuse(400, 'weak_password')
  if (login.error) return giveUp('create-staff', login.error)

  const { data: staffId, error } = await supabase.rpc('add_staff', {
    ...person,
    user_id: login.id,
  })
  if (error) {
    await login.undo()
    const refusal = refusals[error.code]
    return refusal ? refuse(...refusal) : giveUp('create-staff', error)
  }
  return Response.json({ staff_id: staffId }, { status: 201 })
}

export default {
  fetch: withSupabase({ auth: 'user' }, handleCreateStaff),
}
