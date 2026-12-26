import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { PaymentContent } from './payment-content'
import { paymentHistoryTables } from './payment-history'
import { getPayment } from './payment-requests'

export function PaymentPage() {
  return (
    <RoleOnly title={messages.debt.title} roles="money">
      <OpenedPayment />
    </RoleOnly>
  )
}

function OpenedPayment() {
  const client = useClient()
  const { paymentId = '' } = useParams({ strict: false })
  const payment = useQuery({
    queryKey: ['cash', 'debt-payment', paymentId],
    queryFn: () => getPayment(client, paymentId),
  })
  const back = <BackLink to="/finance/debts">{messages.debt.title}</BackLink>

  if (payment.data === undefined) {
    return payment.isError ? (
      <RetryPage error={payment.error} onRetry={() => payment.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (payment.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={payment.data.document_number} isRecord back={back}>
        {payment.data.voided_at ? <StatusBadge status="voided" /> : null}
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <PaymentContent payment={payment.data} />,
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                table="payable_payments"
                recordId={paymentId}
                tables={paymentHistoryTables}
              />
            ),
          },
        ]}
      />
    </section>
  )
}
