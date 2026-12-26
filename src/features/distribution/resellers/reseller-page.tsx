import { useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { orderReaders } from '@/shared/stock/stock-roles'
import { Button } from '@/shared/ui/button'
import { orderKeepers } from '../orders/order-roles'
import { ResellerDebt } from './reseller-debt'
import { ResellerForm } from './reseller-form'
import { resellerHistory } from './reseller-history'
import { ResellerOrders } from './reseller-orders'
import { ResellerPurchases } from './reseller-purchases'
import { archiveReseller, getReseller } from './reseller-requests'

const texts = messages.reseller

export function ResellerPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { resellerId = '' } = useParams({ strict: false })
  const isKeeper = holdsRole(brand, orderKeepers)

  return (
    <RecordPage
      key={resellerId}
      table="resellers"
      recordId={resellerId}
      title={texts.title}
      listPage={{ to: '/resellers' }}
      roles={orderReaders}
      canEdit={isKeeper}
      historyTables={resellerHistory}
      duplicateText={texts.duplicate}
      load={() => getReseller(client, resellerId)}
      archive={(archived) => archiveReseller(client, resellerId, archived)}
      summary={<ResellerDebt resellerId={resellerId} />}
      leadingTabs={[
        {
          id: 'orders',
          label: messages.order.title,
          content: (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-3">
                {isKeeper ? (
                  <Button asChild>
                    <Link to="/orders/new" search={{ reseller: resellerId }}>
                      <Plus aria-hidden className="size-5" />
                      {messages.order.add}
                    </Link>
                  </Button>
                ) : null}
                <ResellerPurchases resellerId={resellerId} />
              </div>
              <ResellerOrders resellerId={resellerId} />
            </div>
          ),
        },
      ]}
    >
      <ResellerForm resellerId={resellerId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
