import { useQuery } from '@tanstack/react-query'
import type { AppClient } from '@/lib/supabase'
import { useClient } from '@/lib/supabase'
import { cn } from '@/shared/cn'

export const photoBucket = 'product-photos'
export type PhotoWidth = 'large' | 'small'

export const photoFile = (path: string, width: PhotoWidth) => `${path}/${width}.jpg`

function readAsAddress(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

async function openPhoto(client: AppClient, path: string, width: PhotoWidth) {
  const { data, error } = await client.storage
    .from(photoBucket)
    .download(photoFile(path, width))
  if (error) throw error
  return readAsAddress(data)
}

export function useProductPhoto(path: string | null, width: PhotoWidth) {
  const client = useClient()
  return useQuery({
    queryKey: ['product-photo', path, width],
    queryFn: () => openPhoto(client, path ?? '', width),
    enabled: path !== null,
    staleTime: Number.POSITIVE_INFINITY,
  })
}

type ProductPhotoProps = {
  code: string
  path: string | null
  width: PhotoWidth
  className?: string
  imageClassName?: string
}

export function ProductPhoto(props: ProductPhotoProps) {
  const { code, path, width, className, imageClassName } = props
  const photo = useProductPhoto(path, width)

  if (photo.data) {
    return (
      <span className={cn('block overflow-hidden bg-paper', className)}>
        <img
          src={photo.data}
          alt={code}
          className={cn('size-full object-cover object-top', imageClassName)}
        />
      </span>
    )
  }
  if (path !== null && !photo.isError) {
    return <span className={cn('block bg-wash', className)} />
  }
  return (
    <span
      className={cn(
        'satin flex items-center justify-center bg-tile tile-lift p-3 text-center',
        className,
      )}
    >
      <span className="title min-w-0 break-words text-xl">{code}</span>
    </span>
  )
}
