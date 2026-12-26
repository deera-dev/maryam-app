import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { OpeningContent } from './opening-content'
import { PurchaseContent } from './purchase-content'
import { purchaseHistoryTables } from './purchase-history'
import { getPurchase, type Purchase } from './purchase-requests'

const lists = {
  fabric: { to: '/fabrics/lots', title: messages.fabricLot.title },
  supply: { to: '/supplies/purchases', title: messages.supplyPurchase.title },
} as const
const openingLists = {
  fabric: { to: '/fabrics/openings', title: messages.openingMaterial.fabricTitle },
  supply: { to: '/supplies/openings', title: messages.openingMaterial.supplyTitle },
} as const

function PurchaseBack({ purchase: { kind, payment } }: { purchase: Purchase }) {
  const { to, title } = (payment === 'opening' ? openingLists : lists)[kind]
  return <BackLink to={to}>{title}</BackLink>
}

export function PurchasePage() {
  const client = useClient()
  const { purchaseId = '' } = useParams({ strict: false })
  const purchase = useQuery({
    queryKey: ['purchases', 'detail', purchaseId],
    queryFn: () => getPurchase(client, purchaseId),
  })
  if (purchase.data === undefined) {
    return purchase.isError ? (
      <RetryPage error={purchase.error} onRetry={() => purchase.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (purchase.data === null) {
    return (
      <ScreenMessage
        title={messages.settings.notFound}
        back={<BackLink to="/">{messages.notFound.backHome}</BackLink>}
      />
    )
  }
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader
        title={purchase.data.document_number}
        isRecord
        back={<PurchaseBack purchase={purchase.data} />}
      >
        {purchase.data.voided_at ? <StatusBadge status="voided" /> : null}
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content:
              purchase.data.payment === 'opening' ? (
                <OpeningContent purchase={purchase.data} />
              ) : (
                <PurchaseContent purchase={purchase.data} />
              ),
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                table="purchases"
                recordId={purchaseId}
                tables={purchaseHistoryTables}
              />
            ),
          },
        ]}
      />
    </section>
  )
}
