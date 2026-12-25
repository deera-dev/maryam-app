import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { expect, inject, test } from 'vitest'

const connect = (key: 'publishableKey' | 'secretKey') =>
  createClient(inject('apiUrl'), inject(key), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
const entry = { message: 'Mail service refused', screen: 'api-test' }

test('server functions and signed-in people can record an error, visitors cannot', async () => {
  const server = await connect('secretKey').rpc('record_error', entry)
  expect(server.data).toEqual(expect.any(String))

  const visitor = connect('publishableKey')
  expect((await visitor.rpc('record_error', entry)).error?.code).toBe('42501')

  const credentials = {
    email: `${randomUUID()}@example.test`,
    password: 'a-long-enough-password',
  }
  await connect('secretKey').auth.admin.createUser({
    ...credentials,
    email_confirm: true,
  })
  await visitor.auth.signInWithPassword(credentials)
  const person = await visitor.rpc('record_error', entry)
  expect(person.data).toEqual(expect.any(String))
  expect(person.data).not.toBe(server.data)
})
