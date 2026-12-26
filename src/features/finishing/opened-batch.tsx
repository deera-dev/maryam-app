import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useClient } from '@/lib/supabase'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { type Batch, getBatch } from './batch-requests'

export function BatchesLink() {
  return <BackLink to="/finishing/batches">{messages.finishingBatch.title}</BackLink>
}

export function OpenedBatch({ children }: { children: (batch: Batch) => ReactNode }) {
  const client = useClient()
  const { batchId = '' } = useParams({ strict: false })
  const { data, isError, error, refetch } = useQuery({
    queryKey: ['finishing', 'batch', batchId],
    queryFn: () => getBatch(client, batchId),
  })

  if (data === undefined) {
    return isError ? (
      <RetryPage error={error} onRetry={() => refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={<BatchesLink />} />
  }
  return children(data)
}
