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
import { PurchaseContent } from './purchase-content'
import { purchaseHistoryTables } from './purchase-history'
import { getPurchase } from './purchase-requests'

export function PurchasePage() {
  const client = useClient()
  const { purchaseId = '' } = useParams({ strict: false })
  const purchase = useQuery({
    queryKey: ['purchases', 'detail', purchaseId],
    queryFn: () => getPurchase(client, purchaseId),
  })
  const back =
    purchase.data?.kind === 'supply' ? (
      <BackLink to="/supplies/purchases">{messages.supplyPurchase.title}</BackLink>
    ) : (
      <BackLink to="/fabrics/lots">{messages.fabricLot.title}</BackLink>
    )

  if (purchase.data === undefined) {
    return purchase.isError ? (
      <RetryPage error={purchase.error} onRetry={() => purchase.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (purchase.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={purchase.data.document_number} isRecord back={back}>
        {purchase.data.voided_at ? <StatusBadge status="voided" /> : null}
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <PurchaseContent purchase={purchase.data} />,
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
