import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { ModelContent } from './model-content'
import { getProductModel } from './model-requests'
import { ModelSupplies } from './model-supplies'

export function ProductCut({ modelId }: { modelId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const model = useQuery({
    queryKey: ['product_models', 'detail', modelId],
    queryFn: () => getProductModel(client, modelId),
  })

  if (!model.data) {
    return model.isError ? (
      <RetryMessage error={model.error} onRetry={() => model.refetch()} />
    ) : (
      <Loading />
    )
  }
  return (
    <div className="flex flex-col gap-8">
      <ModelContent model={model.data} />
      {holdsRole(brand, ['finance']) ? (
        <section aria-labelledby="supplies-used" className="flex flex-col gap-3">
          <h2 id="supplies-used" className="title text-2xl">
            {messages.supply.title}
          </h2>
          <ModelSupplies model={model.data} />
        </section>
      ) : null}
    </div>
  )
}
