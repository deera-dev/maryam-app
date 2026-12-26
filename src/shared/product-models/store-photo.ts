import type { AppClient } from '@/lib/supabase'
import { photoBucket, photoFile } from './product-photo'
import { shrinkPhoto } from './shrink-photo'

type PhotoOwner = { brandId: string; recordId: string }

export async function storePhoto(
  client: AppClient,
  { brandId, recordId }: PhotoOwner,
  file: Blob,
) {
  const photos = await shrinkPhoto(file)
  const photoId = crypto.randomUUID()
  const path = `${brandId}/${recordId}/${photoId}`
  const files = client.storage.from(photoBucket)
  for (const width of ['large', 'small'] as const) {
    const { error } = await files.upload(photoFile(path, width), photos[width], {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
    })
    if (error) throw error
  }
  return { path, photoId }
}
