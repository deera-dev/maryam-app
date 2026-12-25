import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { expect, inject, test } from 'vitest'

const options = { auth: { persistSession: false, autoRefreshToken: false } }
const connect = (key: 'publishableKey' | 'secretKey') =>
  createClient(inject('apiUrl'), inject(key), options)

test('a recovery link is recognisable in the session, and a new password ends the others', async () => {
  const email = `${randomUUID()}@example.test`
  const password = 'a-long-enough-password'
  const admin = connect('secretKey')
  await admin.auth.admin.createUser({ email, password, email_confirm: true })

  const elsewhere = connect('publishableKey')
  await elsewhere.auth.signInWithPassword({ email, password })

  const { data: link } = await admin.auth.admin.generateLink({ type: 'recovery', email })
  const here = connect('publishableKey')
  const opened = await here.auth.verifyOtp({
    type: 'recovery',
    token_hash: link.properties?.hashed_token ?? '',
  })
  expect(opened.error).toBeNull()
  const claims = await here.auth.getClaims()
  expect(claims.data?.claims.amr).toEqual([
    { method: 'otp', timestamp: expect.any(Number) },
  ])

  const changed = await here.auth.updateUser({ password: 'another-long-password' })
  expect(changed.error).toBeNull()
  expect((await here.auth.refreshSession()).error).toBeNull()
  expect((await elsewhere.auth.refreshSession()).error).not.toBeNull()
})
