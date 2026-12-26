import type { ReactNode } from 'react'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { useSellingStores } from './use-stores'

export type Stores = ReturnType<typeof useSellingStores>

export function SellingStores({ children }: { children: (stores: Stores) => ReactNode }) {
  const stores = useSellingStores()
  if (!stores.isLoaded) {
    return stores.error ? (
      <RetryMessage error={stores.error} onRetry={() => stores.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (stores.choices.length === 0) return <p>{messages.location.noneKept}</p>
  return children(stores)
}
