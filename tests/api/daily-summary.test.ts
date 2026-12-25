import { expect, inject, test } from 'vitest'

test.each([[{}], [{ 'x-summary-key': 'wrong' }]])(
  'the daily summary only answers the database: %j',
  async (headers) => {
    const response = await fetch(`${inject('apiUrl')}/functions/v1/daily-summary`, {
      method: 'POST',
      headers,
    })
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({ error: 'refused' })
  },
)
