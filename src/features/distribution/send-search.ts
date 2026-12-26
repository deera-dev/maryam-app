import { readDraftSearch } from '@/shared/drafts/draft-search'

export type SendSearch = { draft?: string; batch?: string }

export function readSendSearch(search: Record<string, unknown>): SendSearch {
  return {
    ...readDraftSearch(search),
    ...(typeof search.batch === 'string' ? { batch: search.batch } : {}),
  }
}
