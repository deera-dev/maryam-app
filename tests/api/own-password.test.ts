import { expect, test } from 'vitest'
import {
  callFunction,
  changePassword,
  connect,
  password,
  signInAs,
  signUp,
} from './staff'

const newPassword = 'another-long-password'

test('someone changes their password, and other devices are signed out', async () => {
  const username = await signUp()
  const elsewhere = await signInAs(username)
  const { token } = await signInAs(username)

  const { status, body } = await changePassword(token, password, newPassword)
  expect(status).toBe(200)
  expect(Object.keys(body).sort()).toEqual(['access_token', 'refresh_token'])
  const here = connect()
  expect((await here.auth.setSession(body)).error).toBeNull()
  expect((await here.auth.refreshSession()).error).toBeNull()
  expect((await elsewhere.client.auth.refreshSession()).error).not.toBeNull()

  expect((await callFunction('sign-in', { username, password })).status).toBe(401)
  await expect(signInAs(username, newPassword)).resolves.toBeDefined()
})

test('the current password is checked, with the same limit as signing in', async () => {
  const { token } = await signInAs(await signUp())
  const change = (current: string, next = newPassword) =>
    callFunction(
      'change-password',
      { current_password: current, password: next },
      { authorization: token, 'x-forwarded-for': 'one-phone' },
    )

  expect(await change(password, password)).toEqual({
    status: 400,
    body: { error: 'same_password' },
  })
  for (let attempt = 0; attempt < 5; attempt++) {
    expect(await change('something-else')).toEqual({
      status: 401,
      body: { error: 'invalid_credentials' },
    })
  }
  expect((await change(password)).status).toBe(429)
})

test('incomplete requests and visitors are refused', async () => {
  const { token } = await signInAs(await signUp())
  expect((await changePassword(token, password, 'short')).status).toBe(400)
  expect((await callFunction('change-password', {})).status).toBe(401)
})

test('someone with an old easy password gets in, and chooses a better one', async () => {
  const username = await signUp()
  const { client } = await signInAs(username)
  const { data } = await client.auth.getUser()
  const old = '12345678'
  await connect('secretKey').auth.admin.updateUserById(data.user?.id ?? '', {
    password: old,
  })

  const { token } = await signInAs(username, old)
  for (const easy of ['87654321', `${username}-1`]) {
    expect(await changePassword(token, old, easy)).toEqual({
      status: 400,
      body: { error: 'weak_password' },
    })
  }
  expect((await changePassword(token, old, newPassword)).status).toBe(200)
})
