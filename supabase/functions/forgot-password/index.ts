import { withSupabase } from '@supabase/server'
import { createAdminClient } from '@supabase/server/core'
import { z } from 'zod'
import { clientAddress, giveUp, refuse } from '../_shared/answers.ts'
import { isEasyPassword } from '../_shared/easy-password.ts'
import { passwordSchema } from '../_shared/login.ts'

const screen = 'forgot-password'
const tokenSchema = z.string().regex(/^[0-9a-f]{64}$/)
const requestSchema = z.discriminatedUnion('step', [
  z.object({ step: z.literal('ask'), username: z.string().trim().min(1).max(100) }),
  z.object({ step: z.literal('check'), token: tokenSchema }),
  z.object({ step: z.literal('finish'), token: tokenSchema, password: passwordSchema }),
])

async function ask(username: string, ipAddress: string) {
  const { data, error } = await createAdminClient()
    .rpc('begin_password_request', { username, ip_address: ipAddress })
    .single<{ allowed: boolean; token: string; code: string }>()
  if (error) return giveUp(screen, error)
  if (!data.allowed) return refuse(429, 'too_many_password_requests')
  return Response.json({ token: data.token, code: data.code }, { status: 201 })
}

async function check(token: string) {
  const { data, error } = await createAdminClient().rpc('check_password_request', {
    token,
  })
  return error ? giveUp(screen, error) : Response.json({ status: data })
}

async function finish(token: string, password: string) {
  if (isEasyPassword(password)) return refuse(400, 'weak_password')
  const database = createAdminClient()
  const { data: loginId, error } = await database.rpc('use_password_request', { token })
  if (error) return giveUp(screen, error)
  if (!loginId) return refuse(410, 'password_request_ended')

  const { error: changeError } = await database.auth.admin.updateUserById(loginId, {
    password,
  })
  if (changeError) {
    await database.rpc('release_password_request', { token })
    return changeError.code === 'weak_password'
      ? refuse(400, 'weak_password')
      : giveUp(screen, changeError)
  }

  const { error: finishError } = await database.rpc('finish_password_change', {
    user_id: loginId,
  })
  if (finishError) await giveUp(screen, finishError)
  return Response.json({})
}

async function handleForgotPassword(request: Request) {
  if (request.method !== 'POST') return refuse(405, 'invalid_request')

  const wanted = requestSchema.safeParse(await request.json().catch(() => null))
  if (!wanted.success) return refuse(400, 'invalid_request')

  switch (wanted.data.step) {
    case 'ask':
      return ask(wanted.data.username, clientAddress(request))
    case 'check':
      return check(wanted.data.token)
    case 'finish':
      return finish(wanted.data.token, wanted.data.password)
  }
}

export default {
  fetch: withSupabase({ auth: 'publishable' }, handleForgotPassword),
}
