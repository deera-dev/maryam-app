import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { receiptPaper, splitPages } from '@/shared/print/paper'
import { PrintPage } from '@/shared/print/print-page'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { getReceipt } from './receipt-requests'
import { ReceiptSheet, rowsPerReceipt } from './receipt-sheet'
import { sewingReaders } from './sewing-roles'

const texts = messages.productionReceipt

export function ReceiptPage() {
  return (
    <RoleOnly title={texts.title} roles={sewingReaders}>
      <PrintReceipt />
    </RoleOnly>
  )
}

function PrintReceipt() {
  const client = useClient()
  const { modelId = '' } = useParams({ strict: false })
  const receipt = useQuery({
    queryKey: ['sewing_cards', 'receipt', modelId],
    queryFn: () => getReceipt(client, modelId),
    refetchOnWindowFocus: false,
  })

  if (receipt.data === undefined) {
    return receipt.isError ? (
      <RetryPage error={receipt.error} onRetry={() => receipt.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  const { data } = receipt
  const back = (
    <BackLink to="/sewing/$modelId" params={{ modelId }}>
      {data.code}
    </BackLink>
  )
  if (data.sizes.length === 0) {
    return <ScreenMessage title={texts.title} body={texts.nothing} back={back} />
  }
  return (
    <PrintPage
      title={texts.title}
      hint={texts.paper}
      printLabel={texts.print}
      paper={receiptPaper}
      back={back}
    >
      {data.sizes.flatMap((size) =>
        splitPages(size.rows, rowsPerReceipt).map((rows, page, pages) => (
          <ReceiptSheet
            key={`${size.name}-${rows[0]?.number}`}
            receipt={data}
            size={size}
            rows={rows}
            offset={page * rowsPerReceipt}
            isLast={page === pages.length - 1}
          />
        )),
      )}
    </PrintPage>
  )
}
