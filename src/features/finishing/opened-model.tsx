import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useClient } from '@/lib/supabase'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { type FinishingModel, getFinishingModel } from './model-requests'

export function useFinishingModel(modelId: string) {
  const client = useClient()
  return useQuery({
    queryKey: ['finishing', 'model', modelId],
    queryFn: () => getFinishingModel(client, modelId),
    enabled: modelId !== '',
  })
}

type ChosenModelProps = {
  modelId: string
  children: (model: FinishingModel) => ReactNode
}

export function ChosenModel({ modelId, children }: ChosenModelProps) {
  const model = useFinishingModel(modelId)
  if (!modelId) return null
  if (model.data === undefined) {
    return model.isError ? (
      <RetryMessage error={model.error} onRetry={() => model.refetch()} />
    ) : (
      <Loading />
    )
  }
  return model.data === null ? <p>{messages.settings.notFound}</p> : children(model.data)
}
