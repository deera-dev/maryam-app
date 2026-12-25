import { readDraftSearch } from '@/shared/drafts/draft-search'

export function readWorkerSearch(search: Record<string, unknown>): {
  draft?: string
  worker?: string
} {
  return {
    ...readDraftSearch(search),
    ...(typeof search.worker === 'string' ? { worker: search.worker } : {}),
  }
}
