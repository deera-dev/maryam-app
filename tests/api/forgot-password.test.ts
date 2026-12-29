import { beforeAll, expect, test } from 'vitest'
import { runSql } from '../run-sql'
import { brandId, callFunction, newOwner, password, signInAs, signUp } from './staff'

const newPassword = 'another-long-password'
const waiting = { status: 200, body: { status: 'waiting' } }
const ended = { status: 410, body: { error: 'password_request_ended' } }

let owner: Awaited<ReturnType<typeof newOwner>>
beforeAll(async () => {
  runSql('delete from private.password_request_tickets')
  owner = await newOwner()
})

const send = (body: Record<string, unknown>, headers = {}) =>
  callFunction('forgot-password', body, headers)
const check = (token: string) => send({ step: 'check', token })
const finish = (token: string, secret = newPassword) =>
  send({ step: 'finish', token, password: secret })

async function ask(username: string) {
  const { status, body } = await send({ step: 'ask', username })
  expect(status).toBe(201)
  expect(body).toEqual({
    token: expect.stringMatching(/^[0-9a-f]{64}$/),
    code: expect.stringMatching(/^[0-9]{4}$/),
  })
  return body as { token: string; code: string }
}

async function approve(username: string, code: string) {
  const { data } = await owner.client.rpc('list_password_requests', {
    brand_id: brandId,
    search: username,
  })
  return owner.client.rpc('approve_password_request', {
    request_id: data?.[0]?.id,
    code,
  })
}

test('someone sets a new password on the phone that asked, after an owner approved', async () => {
  const username = await signUp()
  const elsewhere = await signInAs(username)
  const { token, code } = await ask(username)
  expect(await check(token)).toEqual(waiting)
  expect(await finish(token)).toEqual(ended)

  for (let attempt = 0; attempt < 5; attempt++) {
    await callFunction(
      'sign-in',
      { username, password: 'forgotten' },
      { 'x-forwarded-for': 'one-phone' },
    )
  }
  expect((await approve(username, code)).error).toBeNull()
  expect((await check(token)).body).toEqual({ status: 'approved' })
  expect(await finish(token)).toEqual({ status: 200, body: {} })

  const again = await callFunction(
    'sign-in',
    { username, password: newPassword },
    { 'x-forwarded-for': 'one-phone' },
  )
  expect(again.status).toBe(200)
  expect((await callFunction('sign-in', { username, password })).status).toBe(401)
  expect((await elsewhere.client.auth.refreshSession()).error).not.toBeNull()
  expect(await finish(token, 'yet-another-password')).toEqual(ended)
})

test('two devices cannot use one approval at the same moment', async () => {
  const username = await signUp()
  const { token, code } = await ask(username)
  await approve(username, code)
  const answers = await Promise.all([finish(token), finish(token, 'something-else-long')])
  expect(answers.map(({ status }) => status).sort()).toEqual([200, 410])
})

test('someone who types the username of another person gets nowhere', async () => {
  const username = await signUp()
  const intruder = await ask(username)
  const { token, code } = await ask(username)
  await approve(username, code)
  expect(await finish(intruder.token)).toEqual(ended)
  expect((await check(token)).body).toEqual({ status: 'approved' })
})

test('an unknown username gets the same answers', async () => {
  const { token } = await ask('nobody-at-all')
  expect(await check(token)).toEqual(waiting)
  expect(await finish(token)).toEqual(ended)
})

test('a forgotten first password is replaced by one only its owner knows', async () => {
  const username = await signUp()
  runSql(
    `update public.staff set must_change_password = true where username = '${username}'`,
  )
  const { token, code } = await ask(username)
  await approve(username, code)
  await finish(token)
  const { client } = await signInAs(username, newPassword)
  const account = await client.rpc('my_account').single()
  expect(account.data).toMatchObject({ must_change_password: false })
})

test('one address cannot keep asking', async () => {
  const headers = { 'x-forwarded-for': 'one-impatient-phone' }
  for (let attempt = 0; attempt < 20; attempt++) {
    await send({ step: 'ask', username: `someone-${attempt}` }, headers)
  }
  expect(await send({ step: 'ask', username: 'someone' }, headers)).toEqual({
    status: 429,
    body: { error: 'too_many_password_requests' },
  })
})

test.each([
  [{}],
  [{ step: 'ask' }],
  [{ step: 'ask', username: 'a'.repeat(101) }],
  [{ step: 'check', token: 'guess' }],
  [{ step: 'finish', token: '0'.repeat(64), password: 'short' }],
])('a wrong request is refused: %j', async (body) => {
  expect(await send(body)).toEqual({ status: 400, body: { error: 'invalid_request' } })
})

test('a guessed token and a caller without the app key are refused', async () => {
  expect(await finish('0'.repeat(64))).toEqual(ended)
  const { status } = await send(
    { step: 'ask', username: 'x' },
    { apikey: 'sb_publishable_wrong' },
  )
  expect(status).toBe(401)
})

test('an easy password is refused without using up the approval', async () => {
  const username = await signUp()
  const { token, code } = await ask(username)
  await approve(username, code)
  expect(await finish(token, '12345678')).toEqual({
    status: 400,
    body: { error: 'weak_password' },
  })
  expect((await check(token)).body).toEqual({ status: 'approved' })
  expect(await finish(token)).toEqual({ status: 200, body: {} })
})
