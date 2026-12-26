import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { storePhoto } from '@/shared/product-models/store-photo'
import { type MatchedPhoto, matchPhotos } from './match-photos'

const photosAtOnce = 4

export function useSamplePhotos(brandId: string) {
  const client = useClient()
  const queryClient = useQueryClient()
  const [files, setFiles] = useState<File[]>([])
  const [added, setAdded] = useState(0)
  const missing = useQuery({
    queryKey: ['doubleco', 'missing-photos', brandId],
    queryFn: async () => {
      const { data } = await client
        .rpc('list_missing_sample_photos', { brand_id: brandId })
        .throwOnError()
      return data
    },
  })

  async function addPhoto({ order, file }: MatchedPhoto) {
    const owner = { brandId, recordId: order.work_order_id }
    const { photoId } = await storePhoto(client, owner, file)
    await client
      .rpc('add_old_sample_photo', {
        work_order_id: order.work_order_id,
        photo_id: photoId,
      })
      .throwOnError()
    setAdded((count) => count + 1)
  }

  const add = useMutation({
    networkMode: 'always',
    mutationFn: async (photos: MatchedPhoto[]) => {
      setAdded(0)
      const waiting = [...photos]
      const failures: unknown[] = []
      async function addNext() {
        for (let photo = waiting.shift(); photo; photo = waiting.shift()) {
          await addPhoto(photo).catch((error: unknown) => failures.push(error))
        }
      }
      await Promise.all(Array.from({ length: photosAtOnce }, addNext))
      await queryClient.invalidateQueries()
      if (failures.length > 0) throw failures[0]
    },
  })

  function choose(chosen: FileList | null) {
    add.reset()
    setFiles([...(chosen ?? [])])
  }

  return {
    missing: missing.data ?? [],
    isChosen: files.length > 0,
    ...matchPhotos(missing.data ?? [], files),
    added,
    add,
    choose,
  }
}
