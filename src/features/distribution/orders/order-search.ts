import { readDraftSearch } from '@/shared/drafts/draft-search'

export function readOrderSearch(
  search: Record<string, unknown>,
): ReturnType<typeof readDraftSearch> & { reseller?: string } {
  return {
    ...readDraftSearch(search),
    ...(typeof search.reseller === 'string' ? { reseller: search.reseller } : {}),
  }
}
