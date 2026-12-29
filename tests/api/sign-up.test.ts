import { expect, inject, test } from 'vitest'
import { callFunction, connect, newUsername, password, signInAs } from './staff'

const signUp = (changes: Record<string, unknown> = {}, headers = {}) =>
  callFunction(
    'sign-up',
    {
      username: newUsername(),
      password,
      brand_subdomain: 'contoh-satu',
      ...changes,
    },
    headers,
  )

test('someone signs up with a username, and waits for approval', async () => {
  const username = newUsername()
  expect(await signUp({ username: ` ${username.toUpperCase()} ` })).toEqual({
    status: 201,
    body: {},
  })
  const { client } = await signInAs(username)
  const account = await client.rpc('my_account').single()
  expect(account.data).toMatchObject({ username, status: 'pending' })
})

test('a username is used once, also when two people pick it at the same moment', async () => {
  const username = newUsername()
  const answers = await Promise.all([signUp({ username }), signUp({ username })])
  expect(answers.map(({ status }) => status).sort()).toEqual([201, 409])
  expect(await signUp({ username })).toEqual({
    status: 409,
    body: { error: 'username_taken' },
  })
})

test.each([
  [{ username: 'a' }],
  [{ username: 'has space' }],
  [{ password: 'short' }],
  [{ password: 'a'.repeat(73) }],
  [{ brand_subdomain: 'nowhere' }],
  [{ username: undefined }],
])('a wrong request is refused: %j', async (changes) => {
  expect(await signUp(changes)).toEqual({
    status: 400,
    body: { error: 'invalid_request' },
  })
})

test('one address cannot fill the list of waiting staff', async () => {
  const headers = { 'x-forwarded-for': newUsername() }
  const tries = Array.from({ length: 30 }, () =>
    signUp({ brand_subdomain: 'nowhere' }, headers),
  )
  await Promise.all(tries)
  expect(await signUp({}, headers)).toEqual({
    status: 429,
    body: { error: 'too_many_sign_ups' },
  })
})

test('nobody signs up around the server', async () => {
  const { error } = await connect().auth.signUp({
    email: `${newUsername()}@example.test`,
    password,
  })
  expect(error?.code).toBe('signup_disabled')
  const { status } = await signUp({}, { apikey: inject('publishableKey').slice(0, -1) })
  expect(status).toBe(401)
})

test('a password that is easy to guess is refused, and the username stays free', async () => {
  const username = newUsername()
  for (const easy of ['12345678', 'maryam2026', `${username}1`]) {
    expect(await signUp({ username, password: easy })).toEqual({
      status: 400,
      body: { error: 'weak_password' },
    })
  }
  expect((await signUp({ username })).status).toBe(201)
})
