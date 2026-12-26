import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { useRegions } from '@/shared/customers/use-regions'
import { formatRupiah } from '@/shared/format'
import { activeOrArchived, fileRows, keepDigits } from '@/shared/list/list-file'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { orderReaders } from '@/shared/stock/stock-roles'
import { Button } from '@/shared/ui/button'
import { orderKeepers } from '../orders/order-roles'
import { listResellers, type ResellerRow } from './reseller-requests'
import { resellerTable } from './reseller-table'

const texts = messages.reseller

const resellerFileRows = (resellers: ResellerRow[]) =>
  fileRows(
    [
      [texts.name, ({ name }) => name],
      [texts.region, ({ region }) => region],
      [texts.phone, ({ phone }) => keepDigits(phone)],
      [messages.settings.statusLabel, activeOrArchived],
      [messages.order.unpaidInTable, ({ unpaid }) => unpaid],
    ],
    resellers,
  )

export function ResellersPage() {
  return (
    <RoleOnly title={texts.title} roles={orderReaders}>
      <ResellerList />
    </RoleOnly>
  )
}

function ResellerList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const regions = useRegions()

  return (
    <ListScreen
      key={brand.id}
      screen="resellers"
      icon="people"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        { id: 'regions' as const, label: texts.region, options: regions },
        {
          id: 'unpaid' as const,
          label: messages.order.payment,
          options: [{ value: 'yes', label: texts.withUnpaid }],
        },
        statusFilter,
      ]}
      queryKey={['resellers', brand.id]}
      loadPage={(page) => listResellers(client, brand.id, page)}
      empty={texts.empty}
      table={resellerTable}
      file={{ name: 'reseller', toRows: resellerFileRows }}
      action={
        holdsRole(brand, orderKeepers) ? (
          <Button asChild className="sm:self-start">
            <Link to="/resellers/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <Link
          to="/resellers/$resellerId"
          params={{ resellerId: row.id }}
          className={rowClasses}
        >
          <RecordRow
            name={row.name}
            detail={joinFacts([
              row.region,
              row.phone,
              row.unpaid > 0 && texts.owes.replace('{amount}', formatRupiah(row.unpaid)),
            ])}
            archived={row.archived_at !== null}
          />
        </Link>
      )}
    </ListScreen>
  )
}
