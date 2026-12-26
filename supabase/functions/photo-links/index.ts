import { createAdminClient } from '@supabase/server/core'
import { z } from 'zod'
import { giveUp, refuse } from '../_shared/answers.ts'

const lifetime = 600
const requestSchema = z.object({
  bucket: z.string().min(1).max(100),
  names: z.array(z.string().min(1).max(300)).min(1).max(100),
})

async function handlePhotoLinks(request: Request) {
  const database = createAdminClient()
  const { data: allowed, error } = await database.rpc('check_photo_ticket', {
    ticket: request.headers.get('x-photo-ticket') ?? '',
  })
  if (error) return giveUp('photo-links', error)
  if (!allowed) return refuse(401, 'not_allowed')

  const wanted = requestSchema.safeParse(await request.json().catch(() => null))
  if (!wanted.success) return refuse(400, 'invalid_request')

  const links = await database.storage
    .from(wanted.data.bucket)
    .createSignedUrls(wanted.data.names, lifetime)
  if (links.error) return giveUp('photo-links', links.error)

  return Response.json({
    links: links.data.map(({ path, signedUrl }) => ({
      name: path,
      path: signedUrl ? signedUrl.slice(signedUrl.indexOf('/storage/v1/')) : null,
    })),
  })
}

export default { fetch: handlePhotoLinks }
