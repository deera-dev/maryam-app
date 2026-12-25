import { expect, inject, test } from 'vitest'
import { callFunction, connect, password, signUp } from './staff'

const signIn = (body: Record<string, unknown> | null, key = inject('publishableKey')) =>
  callFunction('sign-in', body, { apikey: key, 'x-forwarded-for': 'one-address' })

test('a username and password give a working session', async () => {
  const username = await signUp()
  const { status, body } = await signIn({ username: username.toUpperCase(), password })
  expect(status).toBe(200)
  expect(Object.keys(body).sort()).toEqual(['access_token', 'refresh_token'])

  const staff = connect()
  const { error } = await staff.auth.setSession(body)
  expect(error).toBeNull()
  const account = await staff.rpc('my_account').single()
  expect(account.data).toMatchObject({ username, status: 'pending' })
})

test('a wrong password and an unknown username get the same answer', async () => {
  const username = await signUp()
  const wrongPassword = await signIn({ username, password: 'something-else' })
  const unknownUsername = await signIn({
    username: `x${username}`.slice(0, 20),
    password,
  })
  expect(wrongPassword).toEqual({ status: 401, body: { error: 'invalid_credentials' } })
  expect(unknownUsername).toEqual(wrongPassword)
})

test('too many wrong tries hold the account back, even with the right password', async () => {
  const username = await signUp()
  for (let attempt = 0; attempt < 5; attempt++) {
    await signIn({ username, password: 'something-else' })
  }
  expect(await signIn({ username, password })).toEqual({
    status: 429,
    body: { error: 'too_many_attempts' },
  })
})

test('signing in clears earlier wrong tries', async () => {
  const username = await signUp()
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
