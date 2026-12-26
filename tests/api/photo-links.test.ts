import { expect, it } from 'vitest'
import { runSql } from '../run-sql'
import { callFunction } from './staff'

const photo = { bucket: 'product-photos', names: ['nobody/nothing/large.jpg'] }

it('gives links only to a ticket of the backup account', async () => {
  const refused = await callFunction('photo-links', photo, { 'x-photo-ticket': '1.x' })
  expect(refused.status).toBe(401)

  const ticket = { 'x-photo-ticket': runSql('select private.issue_photo_ticket()') }
  const answered = await callFunction('photo-links', photo, ticket)
  expect(answered).toMatchObject({
    status: 200,
    body: { links: [{ name: 'nobody/nothing/large.jpg', path: null }] },
  })
  expect((await callFunction('photo-links', { names: [] }, ticket)).status).toBe(400)
})
