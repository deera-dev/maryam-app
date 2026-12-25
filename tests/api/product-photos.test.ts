import { randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import { runSql } from '../run-sql'
import { addBrand, addCut } from '../sample-brand'
import { signInAs, signUp } from './staff'

const smallestJpeg = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64',
)
const jpeg = { contentType: 'image/jpeg' }

async function staffWith(role: string, brandId: string) {
  const username = await signUp()
  runSql(`
    update public.staff set status = 'active' where username = '${username}';
    insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
    select company_id, id, '${brandId}', '${role}' from public.staff where username = '${username}'
  `)
  const { client } = await signInAs(username)
  return client
}

it('keeps a photo that only staff of the brand can open', async () => {
  const subdomain = addBrand()
  addCut(subdomain)
  const [brandId = '', modelId] = runSql(`
    select models.brand_id, models.id from public.product_models as models
    join public.brands on brands.id = models.brand_id where brands.subdomain = '${subdomain}'
  `).split('|')
  const photoId = randomUUID()
  const folder = `${brandId}/${modelId}/${photoId}`
  const warehouse = (await staffWith('distribution', brandId)).storage.from(
    'product-photos',
  )

  for (const width of ['large', 'small']) {
    const { error } = await warehouse.upload(`${folder}/${width}.jpg`, smallestJpeg, jpeg)
    expect(error).toBeNull()
  }
  const again = await warehouse.upload(`${folder}/large.jpg`, smallestJpeg, {
    ...jpeg,
    upsert: true,
  })
  expect(again.error).not.toBeNull()
  const drawing = await warehouse.upload(
    `${brandId}/${modelId}/${randomUUID()}/large.jpg`,
    Buffer.from('<svg/>'),
    { contentType: 'image/svg+xml' },
  )
  expect(drawing.error).not.toBeNull()
  await warehouse.remove([`${folder}/small.jpg`])

  const cutter = (await staffWith('cutting', brandId)).storage.from('product-photos')
  const opened = await cutter.download(`${folder}/small.jpg`)
  expect(opened.data?.size).toBe(smallestJpeg.length)
  const added = await cutter.upload(
    `${brandId}/${modelId}/${randomUUID()}/large.jpg`,
    smallestJpeg,
    jpeg,
  )
  expect(added.error).not.toBeNull()

  const stranger = (await signInAs(await signUp())).client.storage.from('product-photos')
  expect((await stranger.download(`${folder}/small.jpg`)).error).not.toBeNull()
  expect(
    (await fetch(stranger.getPublicUrl(`${folder}/small.jpg`).data.publicUrl)).ok,
  ).toBe(false)
})
