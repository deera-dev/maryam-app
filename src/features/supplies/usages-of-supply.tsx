import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { messages } from '@/shared/messages'
import { listSupplyUsages, usageFilters } from '@/shared/supplies/usage-queries'
import { UsageRow } from './usage-row'
import { usageTable } from './usage-table'

const texts = messages.supplyUsage
const tableOfSupply = {
  ...usageTable,
  columns: usageTable.columns.filter(({ id }) => id !== 'supply'),
}

export function UsagesOfSupply({ supplyId }: { supplyId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RecordRows
      label={texts.listTitle}
      searchLabel={texts.searchModel}
      sorts={texts.sorts}
      filters={usageFilters}
      empty={texts.neverUsed}
      table={tableOfSupply}
      queryKey={['supplies', 'usages', brand.id, 'of-supply', supplyId]}
      loadPage={(page) =>
        listSupplyUsages(client, brand.id, page, { only_supply_id: supplyId })
      }
    >
      {(usage) => <UsageRow usage={usage} />}
    </RecordRows>
  )
}
