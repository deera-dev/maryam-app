import { queryOptions } from '@tanstack/react-query'
import type { AppClient } from '@/lib/supabase'
import { getCardInspection } from '../inspections/inspection-requests'

export const colorsOf = (client: AppClient, cardId: string) =>
  queryOptions({
    queryKey: ['sewing_cards', 'inspection', cardId],
    queryFn: () => getCardInspection(client, cardId),
  })
