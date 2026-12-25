import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { formatSupply, LevelBadge } from '@/shared/supplies/supply-names'
import { listSupplies } from '@/shared/supplies/supply-queries'
import { Button } from '@/shared/ui/button'
import { supplyTable } from './supply-table'
import { BuySupplyLink, SupplyTabs } from './supply-tabs'

const texts = messages.supply

export function SuppliesPage() {
  return (
    <RoleOnly title={texts.title} roles={['finance']}>
      <SupplyList />
    </RoleOnly>
  )
}

function SupplyList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const types = useChoices('supply_types')

  return (
    <ListScreen
      key={brand.id}
      screen="supplies"
      icon="spool"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        { id: 'levels', label: texts.stock, options: toOptions(texts.levels) },
        { id: 'types', label: texts.type, options: inUse(types.data) },
        statusFilter,
      ]}
      queryKey={['supplies', brand.id]}
      loadPage={(page) => listSupplies(client, brand.id, page)}
      empty={texts.empty}
      table={supplyTable}
      top={<SupplyTabs />}
      action={managesBrand(brand) ? <BuySupplyLink /> : null}
      tools={
        managesBrand(brand) ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/supplies/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <Link
          to="/supplies/$supplyId"
          params={{ supplyId: row.id }}
          className={rowClasses}
        >
          <RecordRow
            name={row.name}
            detail={[
              row.code,
              texts.left.replace('{amount}', formatSupply(row.remaining, row.unit)),
            ]
              .filter(Boolean)
              .join(' · ')}
            badge={row.archived_at === null ? <LevelBadge level={row.level} /> : null}
            archived={row.archived_at !== null}
          />
        </Link>
      )}
    </ListScreen>
  )
}
