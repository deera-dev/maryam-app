import { expect, test } from 'vitest'
import { callFunction, newOwner } from './staff'

test('only signed-in staff ask for print signatures', async () => {
  const body = { step: 'sign', data: 'print this' }
  expect((await callFunction('sign-print', body)).status).toBe(401)

  const { token } = await newOwner()
  const ask = (wanted: Record<string, string>) =>
    callFunction('sign-print', wanted, { authorization: token })
  expect(await ask({ step: 'certificate' })).toEqual({
    status: 200,
    body: { certificate: null },
  })
  expect((await ask(body)).status).toBe(503)
  expect((await ask({ step: 'sign', data: '' })).status).toBe(400)
})
