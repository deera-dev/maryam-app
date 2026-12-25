import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDayAndTime, formatNumber } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { inUse } from '@/shared/records/use-choices'
import { stockKeepers, stockReaders } from '@/shared/stock/stock-roles'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { listOpenings } from './opening-requests'
import { openingTable } from './opening-table'

const texts = messages.openingStock

export function OpeningsPage() {
  return (
    <RoleOnly title={texts.title} roles={stockReaders}>
      <OpeningList />
    </RoleOnly>
  )
}

function OpeningList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const locations = useStockLocations()

  return (
    <ListScreen
      key={brand.id}
      screen="opening-stock"
      icon="warehouse"
      title={texts.title}
      back={<BackLink to="/products">{messages.product.title}</BackLink>}
      searchLabel={messages.stock.searchCode}
      sorts={messages.stockMovement.sorts}
      filters={[
        { id: 'dates', label: messages.stockMovement.date, options: [], isDates: true },
        {
          id: 'locations',
          label: messages.location.title,
          options: inUse(locations.data),
        },
        {
          id: 'statuses',
          label: messages.settings.statusLabel,
          options: toOptions(messages.transactionStatus),
        },
      ]}
      queryKey={['stock', 'openings', brand.id]}
      loadPage={(page) => listOpenings(client, brand.id, page)}
      empty={texts.empty}
      table={openingTable}
      action={
        holdsRole(brand, stockKeepers) ? (
          <Button asChild className="sm:self-start">
            <Link to="/stock/openings/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <Link
          to="/stock/openings/$openingId"
          params={{ openingId: row.id }}
          className={rowClasses}
        >
          <RecordRow
            name={[row.model_code, row.period_label].filter(Boolean).join(' · ')}
            detail={[
              row.location_name,
              formatDayAndTime(row.created_at),
              row.created_by_name,
            ]
              .filter(Boolean)
              .join(' · ')}
            amount={{
              value: formatNumber(row.quantity),
              unit: messages.supply.units.piece.toLowerCase(),
            }}
            badge={row.status === 'voided' ? <StatusBadge status="voided" /> : null}
          />
        </Link>
      )}
    </ListScreen>
  )
}
