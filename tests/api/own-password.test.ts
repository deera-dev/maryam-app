import { expect, it } from 'vitest'
import { callFunction, password, signInAs, signUp } from './staff'

const newPassword = 'another-long-password'

it('changes the own password and signs out the other devices', async () => {
  const username = await signUp()
  const otherDevice = await signInAs(username)
  const { client } = await signInAs(username)

  const same = await client.auth.updateUser({ password, current_password: password })
  expect(same.error?.code).toBe('same_password')

  const changed = await client.auth.updateUser({
    password: newPassword,
    current_password: password,
  })
  expect(changed.error).toBeNull()
  expect((await client.auth.refreshSession()).error).toBeNull()
  expect((await otherDevice.client.auth.refreshSession()).error).not.toBeNull()

  const old = await callFunction('sign-in', { username, password })
  expect(old.body).toEqual({ error: 'invalid_credentials' })
  const next = await callFunction('sign-in', { username, password: newPassword })
  expect(next.status).toBe(200)
})
