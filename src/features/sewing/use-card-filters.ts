import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { useSizeFilter } from '@/shared/records/use-size-filter'
import { listMakerChoices } from './maker-choices'

const texts = messages.sewingCard

export function useCardFilters() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const sizes = useSizeFilter()
  const makers = useQuery({
    queryKey: ['workers', brand.id, 'choices'],
    queryFn: () => listMakerChoices(client, brand.id),
  })

  return {
    statuses: {
      id: 'statuses' as const,
      label: messages.settings.statusLabel,
      options: toOptions(texts.statuses),
    },
    rejects: {
      id: 'rejects' as const,
      label: messages.inspection.outcomes.rejected,
      options: [{ value: 'yes', label: texts.withRejects }],
    },
    sizes,
    dates: { id: 'dates' as const, label: texts.takenOn, options: [], isDates: true },
    workers: {
      id: 'workers' as const,
      label: messages.worker.kinds.sewing,
      options: makers.data?.workers ?? [],
    },
    workshops: {
      id: 'workshops' as const,
      label: messages.workshop.title,
      options: makers.data?.workshops ?? [],
    },
  }
}
