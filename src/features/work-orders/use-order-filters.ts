import { toOptions } from '@/shared/list/to-options'
import type { ListFilter } from '@/shared/list/use-list-choices'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { useSizes } from '@/shared/records/use-sizes'
import type { WorkOrderFilter } from './work-order-requests'

const texts = messages.workOrder

export function useOrderFilters(): ListFilter<WorkOrderFilter>[] {
  const cutters = inUse(useChoices('cutters').data)
  const fabrics = inUse(useChoices('fabrics').data)
  const sizes = (useSizes().data ?? []).map(({ id, name }) => ({
    value: id,
    label: name,
  }))
  return [
    {
      id: 'statuses',
      label: messages.settings.statusLabel,
      options: toOptions(texts.statuses),
    },
    { id: 'cutters', label: messages.cutter.title, options: cutters },
    { id: 'fabrics', label: messages.cutting.mainFabric, options: fabrics },
    { id: 'sizes', label: messages.size.title, options: sizes },
    { id: 'samples', label: texts.sample, options: toOptions(texts.samples) },
    { id: 'dates', label: texts.date, options: [], isDates: true },
  ]
}
