import { readModelSearch } from '@/shared/product-models/model-search'

export type SendSearch = ReturnType<typeof readModelSearch> & { batch?: string }

export function readSendSearch(search: Record<string, unknown>): SendSearch {
  return {
    ...readModelSearch(search),
    ...(typeof search.batch === 'string' ? { batch: search.batch } : {}),
  }
}
