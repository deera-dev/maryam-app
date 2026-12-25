import { beforeAll, expect, test } from 'vitest'
import {
  brandId,
  callFunction,
  newOwner,
  newUsername,
  password,
  signInAs,
  signUp,
} from './staff'

let owner: Awaited<ReturnType<typeof newOwner>>
beforeAll(async () => {
  owner = await newOwner()
})

const create = (token: string, changes: Record<string, unknown> = {}) =>
  callFunction(
    'create-staff',
    {
      username: newUsername(),
      password,
      brand_id: brandId,
      roles: ['cashier'],
      ...changes,
    },
    { authorization: token },
  )

test('an owner creates an account that works at once', async () => {
  const username = newUsername()
  const { status, body } = await create(owner.token, { username })
  expect(status).toBe(201)
  expect(body).toEqual({ staff_id: expect.any(String) })

  const { client } = await signInAs(username)
  const brands = await client.rpc('my_brands')
  expect(brands.data).toMatchObject([
    { id: brandId, is_owner: false, roles: ['cashier'] },
  ])
})

test('a refused account leaves nothing behind', async () => {
  const username = newUsername()
  expect(await create(owner.token, { username, roles: ['boss'] })).toEqual({
    status: 400,
    body: { error: 'invalid_request' },
  })
  expect((await create(owner.token, { username })).status).toBe(201)
  expect(await create(owner.token, { username })).toEqual({
    status: 409,
    body: { error: 'username_taken' },
  })
})

test('only owners create accounts and set passwords', async () => {
  const username = newUsername()
  const { body } = await create(owner.token, { username, roles: ['admin'] })
  const admin = await signInAs(username)
  const refused = { status: 403, body: { error: 'not_allowed' } }
  expect(await create(admin.token)).toEqual(refused)
  expect(
    await callFunction(
      'set-staff-password',
      { staff_id: body.staff_id, password },
      { authorization: admin.token },
    ),
  ).toEqual(refused)
  expect((await callFunction('create-staff', {})).status).toBe(401)
  expect((await callFunction('set-staff-password', {})).status).toBe(401)
})

test('a new password from the owner replaces the old one and ends open sessions', async () => {
  const username = await signUp()
  const elsewhere = await signInAs(username)
  const { data: person } = await owner.client
    .from('staff')
    .select('id')
    .eq('username', username)
    .single()

  const changed = await callFunction(
    'set-staff-password',
    { staff_id: person?.id, password: 'another-long-password' },
    { authorization: owner.token },
  )
  expect(changed).toEqual({ status: 200, body: {} })
  expect((await elsewhere.client.auth.refreshSession()).error).not.toBeNull()
  expect((await callFunction('sign-in', { username, password })).status).toBe(401)
  await expect(signInAs(username, 'another-long-password')).resolves.toBeDefined()
})

test('an owner cannot take over the account of an owner', async () => {
  const other = await newOwner()
  const { data: person } = await other.client
    .from('staff')
    .select('id')
    .eq('username', other.username)
    .single()
  const { status } = await callFunction(
    'set-staff-password',
    { staff_id: person?.id, password: 'another-long-password' },
    { authorization: owner.token },
  )
  expect(status).toBe(403)
})
