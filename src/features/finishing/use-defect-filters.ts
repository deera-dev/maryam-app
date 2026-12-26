import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { useSizeFilter } from '@/shared/records/use-size-filter'
import { useReasons } from './defects-field'

const texts = messages.finishingDefect

export function useDefectFilters() {
  const reasons = useReasons()
  const sizes = useSizeFilter()
  return [
    { id: 'dates' as const, label: texts.day, options: [], isDates: true },
    sizes,
    {
      id: 'reasons' as const,
      label: messages.inspection.reason,
      options: (reasons.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
    },
    {
      id: 'statuses' as const,
      label: messages.settings.statusLabel,
      options: toOptions(texts.statuses),
    },
  ]
}
