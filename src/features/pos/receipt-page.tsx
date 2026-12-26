import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { OpenedSale } from './opened-sale'
import { writeReturnReceipt, writeSaleReceipt } from './receipt-text'
import { ReceiptView } from './receipt-view'
import { getReturn, returnKey } from './return-requests'
import { saleReaders } from './sale-roles'

const texts = messages.receipt

export function ReceiptPage() {
  return (
    <RoleOnly title={texts.title} roles={saleReaders}>
      <OpenedSale>
        {(sale) => (
          <ReceiptView
            number={sale.document_number}
            write={writeSaleReceipt(sale)}
            page={{ to: '/sales/$saleId', params: { saleId: sale.id } }}
          />
        )}
      </OpenedSale>
    </RoleOnly>
  )
}

export function ReturnReceiptPage() {
  return (
    <RoleOnly title={texts.title} roles={saleReaders}>
      <OpenedReturnReceipt />
    </RoleOnly>
  )
}

function OpenedReturnReceipt() {
  const client = useClient()
  const { returnId = '' } = useParams({ strict: false })
  const returned = useQuery({
    queryKey: returnKey(returnId),
    queryFn: () => getReturn(client, returnId),
  })
  if (returned.data) {
    return (
      <ReceiptView
        number={returned.data.document_number}
        write={writeReturnReceipt(returned.data)}
        page={{ to: '/sales/returns/$returnId', params: { returnId } }}
      />
    )
  }
  if (returned.data === null) {
    return (
      <ScreenMessage
        title={messages.settings.notFound}
        back={<BackLink to="/sales/returns">{messages.salesReturn.title}</BackLink>}
      />
    )
  }
  return returned.isError ? (
    <RetryPage error={returned.error} onRetry={() => returned.refetch()} />
  ) : (
    <LoadingPage />
  )
}
