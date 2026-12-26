import { expect, inject, test } from 'vitest'
import { runSql } from '../run-sql'
import { brandId, newOwner } from './staff'

const address = `${inject('apiUrl')}/functions/v1/send-notifications`

test.each([[{}], [{ 'x-push-key': 'wrong' }]])(
  'notifications are only sent for the database: %j',
  async (headers) => {
    const response = await fetch(address, { method: 'POST', headers })
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({ error: 'refused' })
  },
)

test('the first round makes the keys, and the app reads only the public one', async () => {
  runSql(
    "delete from vault.secrets where name in ('push_public_key', 'push_private_key')",
  )
  const pushKey = runSql(
    "select decrypted_secret from vault.decrypted_secrets where name = 'push_request_key'",
  )
  const ask = () => fetch(address, { method: 'POST', headers: { 'x-push-key': pushKey } })
  const response = await ask()
  expect(await response.json()).toMatchObject({ gone: 0, failed: 0 })
  const { client } = await newOwner()
  const { data: key } = await client.rpc('get_push_key')
  expect(key).toMatch(/^[\w-]{87}$/)

  await ask()
  const { data: laterKey } = await client.rpc('get_push_key')
  expect(laterKey).toBe(key)

  const { data: unread } = await client.rpc('count_unread_notifications', {
    brand_id: brandId,
  })
  expect(unread).toBe(0)
})
