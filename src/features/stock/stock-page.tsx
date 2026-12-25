import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { useSizes } from '@/shared/records/use-sizes'
import { formatSets } from '@/shared/stock/stock-lines'
import { stockKeepers, stockReaders } from '@/shared/stock/stock-roles'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { Button } from '@/shared/ui/button'
import { listStock } from './stock-requests'

const texts = messages.stock

export function StockPage() {
  return (
    <RoleOnly title={texts.title} roles={stockReaders}>
      <StockList />
    </RoleOnly>
  )
}

function StockList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const locations = useStockLocations()
  const colors = useChoices('colors')
  const sizes = useSizes()

  return (
    <ListScreen
      key={brand.id}
      screen="stock"
      icon="gown"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        {
          id: 'locations',
          label: messages.location.title,
          options: inUse(locations.data),
        },
        {
          id: 'sizes',
          label: messages.size.title,
          options: (sizes.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
        },
        { id: 'levels', label: texts.level, options: toOptions(texts.levels) },
        { id: 'colors', label: messages.color.title, options: inUse(colors.data) },
      ]}
      queryKey={['stock', brand.id]}
      loadPage={(page) => listStock(client, brand.id, page)}
      empty={texts.empty}
      action={
        holdsRole(brand, stockKeepers) ? (
          <Button asChild className="sm:self-start">
            <Link to="/stock/openings/new">
              <Plus aria-hidden className="size-5" />
              {messages.openingStock.title}
            </Link>
          </Button>
        ) : null
      }
    >
      {({ id, code, period_label, main_fabric_name, quantity, set_count }) => (
        <Link to="/stock/models/$modelId" params={{ modelId: id }} className={rowClasses}>
          <RecordRow
            name={[code, period_label].filter(Boolean).join(' · ')}
            detail={`${main_fabric_name} · ${formatSets(set_count)}`}
            amount={{
              value: formatNumber(quantity),
              unit: messages.supply.units.piece.toLowerCase(),
            }}
          />
        </Link>
      )}
    </ListScreen>
  )
}
