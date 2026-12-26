import { readDraftSearch } from '@/shared/drafts/draft-search'

export type PaymentSearch = { draft?: string; supplier?: string; debt?: string }

export function readPaymentSearch(search: Record<string, unknown>): PaymentSearch {
  const { supplier, debt } = search
  return {
    ...readDraftSearch(search),
    ...(typeof supplier === 'string' ? { supplier } : {}),
    ...(typeof debt === 'string' ? { debt } : {}),
  }
}
