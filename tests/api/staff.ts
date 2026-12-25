import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { inject } from 'vitest'
import { runSql } from '../run-sql'

export const password = 'a-long-enough-password'
export const brandId = '20000000-0000-4000-8000-000000000001'

export function connect(key: 'publishableKey' | 'secretKey' = 'publishableKey') {
  return createClient(inject('apiUrl'), inject(key), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export function newUsername() {
  return `t${randomUUID().replaceAll('-', '').slice(0, 12)}`
}

type Body = Record<string, unknown> | null

export async function callFunction(
  name: string,
  body: Body,
  headers: Record<string, string> = {},
) {
  const response = await fetch(`${inject('apiUrl')}/functions/v1/${name}`, {
    method: 'POST',
    headers: {
      apikey: inject('publishableKey'),
      'content-type': 'application/json',
      'x-forwarded-for': randomUUID(),
      ...headers,
    },
    body: JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}

export async function signUp(username = newUsername()) {
  await callFunction('sign-up', { username, password, brand_subdomain: 'contoh-satu' })
  return username
}

export async function signInAs(username: string, secret = password) {
  const { body } = await callFunction('sign-in', { username, password: secret })
  const client = connect()
  const { data, error } = await client.auth.setSession(body)
  if (error) throw error
  return { client, token: `Bearer ${data.session?.access_token}` }
}

export function changePassword(token: string, current: string, next: string) {
  return callFunction(
    'change-password',
    { current_password: current, password: next },
    { authorization: token },
  )
}

export async function newOwner(level: 'owner' | 'developer' = 'owner') {
  const username = await signUp()
  runSql(`select private.make_${level}('${username}')`)
  return { username, ...(await signInAs(username)) }
}
