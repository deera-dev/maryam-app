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
import { locationKeepers, stockReaders } from '@/shared/stock/stock-roles'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { Button } from '@/shared/ui/button'
import { listStockCounts } from './count-requests'
import { CountStatus } from './count-status'
import { countTable } from './count-table'

const texts = messages.stockCount

export function CountsPage() {
  return (
    <RoleOnly title={texts.title} roles={stockReaders}>
      <CountList />
    </RoleOnly>
  )
}

function CountList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const locations = useStockLocations()

  return (
    <ListScreen
      key={brand.id}
      screen="stock-counts"
      icon="clipboard"
      title={texts.title}
      back={<BackLink to="/products">{messages.product.title}</BackLink>}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        {
          id: 'dates',
          label: messages.stockMovement.date,
          options: [],
          isDates: true,
        },
        {
          id: 'locations',
          label: messages.location.title,
          options: inUse(locations.data),
        },
        {
          id: 'statuses',
          label: messages.settings.statusLabel,
          options: toOptions(texts.statuses),
        },
        {
          id: 'difference',
          label: texts.difference,
          options: [{ value: 'yes', label: texts.withDifference }],
        },
      ]}
      queryKey={['stock', 'counts', brand.id]}
      loadPage={(page) => listStockCounts(client, brand.id, page)}
      empty={texts.empty}
      table={countTable}
      action={
        holdsRole(brand, locationKeepers) ? (
          <Button asChild className="sm:self-start">
            <Link to="/stock/counts/new">
              <Plus aria-hidden className="size-5" />
              {texts.start}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <Link
          to="/stock/counts/$countId"
          params={{ countId: row.id }}
          className={rowClasses}
        >
          <RecordRow
            name={row.location_name}
            detail={[
              row.document_number,
              formatDayAndTime(row.created_at),
              row.created_by_name,
              texts.models.replace('{amount}', formatNumber(row.model_count)),
            ]
              .filter(Boolean)
              .join(' · ')}
            {...(row.status === 'finished'
              ? {
                  amount: {
                    value: formatNumber(row.difference),
                    unit: texts.difference.toLowerCase(),
                  },
                }
              : { badge: <CountStatus status={row.status} /> })}
          />
        </Link>
      )}
    </ListScreen>
  )
}
