import { readDraftSearch } from '@/shared/drafts/draft-search'

type ModelSearch = ReturnType<typeof readDraftSearch> & {
  model?: string
  models?: string
}

export function readModelSearch(search: Record<string, unknown>): ModelSearch {
  return {
    ...readDraftSearch(search),
    ...(typeof search.model === 'string' ? { model: search.model } : {}),
    ...(typeof search.models === 'string' ? { models: search.models } : {}),
  }
}

export function askedModels({ model, models = '' }: ModelSearch) {
  const ids = [model ?? '', ...models.split(',')].filter(Boolean)
  return [...new Set(ids)]
}
