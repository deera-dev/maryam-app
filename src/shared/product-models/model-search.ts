import { readDraftSearch } from '@/shared/drafts/draft-search'

export function readModelSearch(
  search: Record<string, unknown>,
): ReturnType<typeof readDraftSearch> & { model?: string } {
  return {
    ...readDraftSearch(search),
    ...(typeof search.model === 'string' ? { model: search.model } : {}),
  }
}
