import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { formatSupply, LevelBadge, type SupplyUnit } from '@/shared/supplies/supply-names'
import { getSupply, getSupplyStock } from '@/shared/supplies/supply-queries'
import { Button } from '@/shared/ui/button'
import { PurchasesOfSupply } from './purchases-of-supply'
import { SupplyForm } from './supply-form'
import { supplyHistoryTables } from './supply-history'
import { archiveSupply } from './supply-requests'
import { UsagesOfSupply } from './usages-of-supply'

const texts = messages.supply

export function SupplyPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { supplyId = '' } = useParams({ strict: false })
  const load = () => getSupply(client, supplyId)
  const supply = useQuery({ queryKey: ['supplies', 'detail', supplyId], queryFn: load })
  const purchases = {
    id: 'purchases',
    label: messages.supplyPurchase.short,
    content: <PurchasesOfSupply supplyId={supplyId} />,
  }
  const usages = {
    id: 'usages',
    label: messages.supplyUsage.short,
    content: <UsagesOfSupply supplyId={supplyId} />,
  }

  return (
    <RecordPage
      key={supplyId}
      table="supplies"
      recordId={supplyId}
      title={texts.title}
      listPage={{ to: '/supplies' }}
      roles={['finance']}
      canEdit={managesBrand(brand)}
      historyTables={supplyHistoryTables}
      duplicateText={texts.duplicateRestore}
      load={load}
      archive={(archived) => archiveSupply(client, supplyId, archived)}
      summary={
        supply.data ? <SupplyStock supplyId={supplyId} unit={supply.data.unit} /> : null
      }
      leadingTabs={[purchases, usages]}
    >
      <SupplyForm supplyId={supplyId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}

function SupplyStock({ supplyId, unit }: { supplyId: string; unit: SupplyUnit }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { data: stock } = useQuery({
    queryKey: ['supplies', 'stock', supplyId],
    queryFn: () => getSupplyStock(client, supplyId),
  })

  return (
    <>
      <p className="min-h-8 font-bold text-xl">
        {stock
          ? texts.left.replace('{amount}', formatSupply(stock.remaining, unit))
          : null}
      </p>
      {stock ? <LevelBadge level={stock.level} /> : null}
      {managesBrand(brand) ? (
        <Button asChild variant="onSatin">
          <Link to="/supplies/buy">{messages.buySupply.title}</Link>
        </Button>
      ) : null}
    </>
  )
}
