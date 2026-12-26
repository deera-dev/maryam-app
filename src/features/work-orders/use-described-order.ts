import { formatDay } from '@/shared/format'
import { messages } from '@/shared/messages'
import { nameOf, useChoices } from '@/shared/records/use-choices'
import { useSizes } from '@/shared/records/use-sizes'
import { readIds } from './work-order-rules'

const { samples, photo } = messages.workOrder

export function useDescribedOrder() {
  const cutters = useChoices('cutters')
  const fabrics = useChoices('fabrics')
  const sizes = useSizes()
  const nameFabric = (id: string) => nameOf(fabrics.data, id)

  return {
    ordered_on: (day: string) => (day ? formatDay(day) : ''),
    cutter_id: (id: string) => nameOf(cutters.data, id),
    main_fabric_id: nameFabric,
    combination_fabric_ids: (ids: string) => readIds(ids).map(nameFabric).join(', '),
    size_ids: (content: string) => {
      const ids = readIds(content)
      return (sizes.data ?? [])
        .filter(({ id }) => ids.includes(id))
        .map(({ name }) => name)
        .join(', ')
    },
    sample: (sample: string) => samples[sample === 'changed' ? 'changed' : 'same'],
    photo_path: (path: string) => (path ? photo : ''),
  }
}
