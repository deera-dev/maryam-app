import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { searchSupplyUsages } from '@/shared/supplies/usage-queries'
import { Button } from '@/shared/ui/button'
import { SupplyTabs } from './supply-tabs'
import { UsageRow } from './usage-row'
import { usageTable } from './usage-table'

const texts = messages.supplyUsage
const dateFilter = {
  id: 'dates' as const,
  label: texts.date,
  options: [],
  isDates: true,
}

export function SupplyUsagesPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={messages.supply.title} roles={['finance']}>
      <ListScreen
        key={brand.id}
        screen="supply-usages"
        icon="spool"
        title={messages.supply.title}
        label={texts.listTitle}
        top={<SupplyTabs />}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={[dateFilter]}
        queryKey={['supplies', 'usages', brand.id]}
        loadPage={(page) => searchSupplyUsages(client, brand.id, page)}
        empty={texts.nothingUsed}
        table={usageTable}
        action={
          managesBrand(brand) ? (
            <Button asChild className="sm:self-start">
              <Link to="/supplies/use">
                <Plus aria-hidden className="size-5" />
                {texts.record}
              </Link>
            </Button>
          ) : null
        }
      >
        {(usage) => <UsageRow usage={usage} namesSupply />}
      </ListScreen>
    </RoleOnly>
  )
}
