import { supabase } from '@/shared/lib/supabase'
import { shrinkPhoto } from '../../../src/shared/product-models/shrink-photo'
import { photoBucket } from './orders'
import { Rejection } from './rejection'

export async function storePhoto(folder: string, file: File) {
  const photos = await shrinkPhoto(file).catch(() => {
    throw new Rejection('PHOTO_UNREADABLE')
  })
  const photoId = crypto.randomUUID()
  for (const width of ['large', 'small'] as const) {
    const { error } = await supabase.storage
      .from(photoBucket)
      .upload(`${folder}/${photoId}/${width}.jpg`, photos[width], {
        contentType: 'image/jpeg',
        cacheControl: '31536000',
      })
    if (error) throw new Rejection('PHOTO_UPLOAD_FAILED')
  }
  return photoId
}
