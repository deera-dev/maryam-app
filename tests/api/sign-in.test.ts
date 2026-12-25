import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { expect, inject, test } from 'vitest'

const password = 'a-long-enough-password'
const apiUrl = inject('apiUrl')
const admin = createClient(apiUrl, inject('secretKey'), {
  auth: { persistSession: false, autoRefreshToken: false },
})

async function createStaff({ confirmed = true } = {}) {
  const username = `t${randomUUID().replaceAll('-', '').slice(0, 12)}`
  const { error } = await admin.auth.admin.createUser({
    email: `${username}@example.test`,
    password,
    email_confirm: confirmed,
    user_metadata: { username, brand_subdomain: 'contoh-satu' },
  })
  if (error) throw error
  return username
}

async function signIn(body: unknown, key = inject('publishableKey')) {
  const response = await fetch(`${apiUrl}/functions/v1/sign-in`, {
    method: 'POST',
    headers: { apikey: key, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}

test('a username and password give a working session', async () => {
  const username = await createStaff()
  const { status, body } = await signIn({ username: username.toUpperCase(), password })
  expect(status).toBe(200)
  expect(Object.keys(body).sort()).toEqual(['access_token', 'refresh_token'])

  const staff = createClient(apiUrl, inject('publishableKey'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error } = await staff.auth.setSession(body)
  expect(error).toBeNull()
  const account = await staff.rpc('my_account').single()
  expect(account.data).toMatchObject({ username, status: 'pending' })
})

test('a wrong password and an unknown username get the same answer', async () => {
  const username = await createStaff()
  const wrongPassword = await signIn({ username, password: 'something-else' })
  const unknownUsername = await signIn({
    username: `x${username}`.slice(0, 20),
    password,
  })
  expect(wrongPassword).toEqual({ status: 401, body: { error: 'invalid_credentials' } })
  expect(unknownUsername).toEqual(wrongPassword)
})

test('an unconfirmed email is only mentioned to someone who knows the password', async () => {
  const username = await createStaff({ confirmed: false })
  expect(await signIn({ username, password: 'something-else' })).toEqual({
    status: 401,
    body: { error: 'invalid_credentials' },
  })
  expect(await signIn({ username, password })).toEqual({
    status: 403,
    body: { error: 'email_not_confirmed' },
  })
})

test('too many wrong tries hold the account back, even with the right password', async () => {
  const username = await createStaff()
  for (let attempt = 0; attempt < 5; attempt++) {
    await signIn({ username, password: 'something-else' })
  }
  expect(await signIn({ username, password })).toEqual({
    status: 429,
    body: { error: 'too_many_attempts' },
  })
})

test('signing in clears earlier wrong tries', async () => {
  const username = await createStaff()
  for (let round = 0; round < 2; round++) {
    for (let attempt = 0; attempt < 4; attempt++) {
      await signIn({ username, password: 'something-else' })
    }
    expect((await signIn({ username, password })).status).toBe(200)
  }
})

test.each([
  [{}],
  [{ username: 'someone' }],
  [{ username: 'someone', password: 12 }],
  [{ username: 'a'.repeat(200), password }],
  [null],
])('an incomplete request is refused: %j', async (body) => {
  expect(await signIn(body)).toEqual({ status: 400, body: { error: 'invalid_request' } })
})

test('a caller without the app key is refused', async () => {
  const { status } = await signIn(
    { username: 'someone', password },
    'sb_publishable_wrong',
  )
  expect(status).toBe(401)
})
