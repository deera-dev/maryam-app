import { useRef } from 'react'
import { useClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import { isConnectionError, isSavedAlready } from '@/shared/error-messages'
import { recordSale } from './sale-requests'

type SentSale = Parameters<typeof recordSale>[1]

export function useRecordSale() {
  const client = useClient()
  const unanswered = useRef(new Set<string>())

  return async (sale: SentSale, draft: DraftKey) => {
    const sent = JSON.stringify(sale)
    const { current: earlier } = unanswered
    try {
      await recordSale(client, sale, draft)
    } catch (error) {
      if (isConnectionError(error)) earlier.add(sent)
      const isSaved = isSavedAlready(error) && earlier.size === 1 && earlier.has(sent)
      if (!isSaved) throw error
    }
    earlier.clear()
  }
}
