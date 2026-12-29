import { beforeAll, expect, test } from 'vitest'
import {
  brandId,
  callFunction,
  changePassword,
  newOwner,
  newUsername,
  password,
  signInAs,
  signUp,
} from './staff'

let owner: Awaited<ReturnType<typeof newOwner>>
let developer: typeof owner
beforeAll(async () => {
  owner = await newOwner()
  developer = await newOwner('developer')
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

test('an account from the owner works after its first password is changed', async () => {
  const username = newUsername()
  const { status, body } = await create(owner.token, { username })
  expect(status).toBe(201)
  expect(body).toEqual({ staff_id: expect.any(String) })

  const first = await signInAs(username)
  expect((await first.client.rpc('my_brands')).data).toEqual([])
  await changePassword(first.token, password, 'another-long-password')

  const { client } = await signInAs(username, 'another-long-password')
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

test('only owners create accounts, and only the developer sets passwords', async () => {
  const username = newUsername()
  const { body } = await create(owner.token, { username, roles: ['admin'] })
  const admin = await signInAs(username)
  const refused = { status: 403, body: { error: 'not_allowed' } }
  expect(await create(admin.token)).toEqual(refused)
  for (const { token } of [admin, owner]) {
    expect(
      await callFunction(
        'set-staff-password',
        { staff_id: body.staff_id, password },
        { authorization: token },
      ),
    ).toEqual(refused)
  }
  expect((await callFunction('create-staff', {})).status).toBe(401)
  expect((await callFunction('set-staff-password', {})).status).toBe(401)
})

test('a new password from the developer replaces the old one and ends open sessions', async () => {
  const username = await signUp()
  const elsewhere = await signInAs(username)
  const { data: person } = await developer.client
    .from('staff')
    .select('id')
    .eq('username', username)
    .single()

  const changed = await callFunction(
    'set-staff-password',
    { staff_id: person?.id, password: 'another-long-password' },
    { authorization: developer.token },
  )
  expect(changed).toEqual({ status: 200, body: {} })
  expect((await elsewhere.client.auth.refreshSession()).error).not.toBeNull()
  expect((await callFunction('sign-in', { username, password })).status).toBe(401)
  await expect(signInAs(username, 'another-long-password')).resolves.toBeDefined()
})

test('nobody can take over the account of a developer', async () => {
  const other = await newOwner('developer')
  const { data: person } = await other.client
    .from('staff')
    .select('id')
    .eq('username', other.username)
    .single()
  const { status } = await callFunction(
    'set-staff-password',
    { staff_id: person?.id, password: 'another-long-password' },
    { authorization: developer.token },
  )
  expect(status).toBe(403)
})

test('an easy password is refused for the account of someone else', async () => {
  const refused = { status: 400, body: { error: 'weak_password' } }
  const username = newUsername()
  expect(await create(owner.token, { username, password: '12345678' })).toEqual(refused)
  expect(await create(owner.token, { username, password: username })).toEqual(refused)
  const { status, body } = await create(owner.token, { username })
  expect(status).toBe(201)
  expect(
    await callFunction(
      'set-staff-password',
      { staff_id: body.staff_id, password: 'qwerty123' },
      { authorization: developer.token },
    ),
  ).toEqual(refused)
  await expect(signInAs(username)).resolves.toBeDefined()
})
