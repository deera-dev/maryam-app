import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { toOptions } from '@/shared/list/to-options'
import type { ListFilter } from '@/shared/list/use-list-choices'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { useSizes } from '@/shared/records/use-sizes'
import { stockReaders } from '@/shared/stock/stock-roles'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import type { ProductFilter } from './product-requests'
import { priceReaders } from './product-roles'

const texts = messages.product

export function useProductFilters(): ListFilter<ProductFilter>[] {
  const { brand } = useCurrentStaff()
  const locations = useStockLocations()
  const sizes = useSizes()
  const colors = useChoices('colors')
  const cutters = useChoices('cutters')
  const fabrics = useChoices('fabrics')
  const seesStock = holdsRole(brand, stockReaders)
  const { photo, price } = texts.gaps
  const gaps = holdsRole(brand, priceReaders) ? { photo, price } : { photo }

  const filters: ListFilter<ProductFilter>[] = [
    {
      id: 'levels',
      label: texts.level,
      options: seesStock ? toOptions(texts.levels) : [],
    },
    {
      id: 'locations',
      label: messages.location.title,
      options: seesStock ? inUse(locations.data) : [],
    },
    {
      id: 'sizes',
      label: messages.size.title,
      options: (sizes.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
    },
    { id: 'colors', label: messages.color.title, options: inUse(colors.data) },
    { id: 'gaps', label: texts.gap, options: toOptions(gaps) },
    { id: 'dates', label: messages.cutting.date, options: [], isDates: true },
    { id: 'cutters', label: messages.cutter.title, options: inUse(cutters.data) },
    { id: 'fabrics', label: messages.cutting.mainFabric, options: inUse(fabrics.data) },
    {
      id: 'statuses',
      label: messages.settings.statusLabel,
      options: toOptions(messages.productModel.statuses),
    },
  ]
  return filters.filter(({ options, isDates }) => isDates || options.length > 0)
}
