import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useClient } from '@/lib/supabase'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { getSale, type Sale } from './sale-requests'

export function SalesLink() {
  return <BackLink to="/sales">{messages.sale.title}</BackLink>
}

export function OpenedSale({ children }: { children: (sale: Sale) => ReactNode }) {
  const client = useClient()
  const { saleId = '' } = useParams({ strict: false })
  const sale = useQuery({
    queryKey: ['sales', 'detail', saleId],
    queryFn: () => getSale(client, saleId),
  })

  if (sale.data === undefined) {
    return sale.isError ? (
      <RetryPage error={sale.error} onRetry={() => sale.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (sale.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={<SalesLink />} />
  }
  return children(sale.data)
}
