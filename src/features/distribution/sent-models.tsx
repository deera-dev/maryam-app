import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { X } from 'lucide-react'
import { type AppClient, useClient } from '@/lib/supabase'
import { formatNumber } from '@/shared/format'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { getModelCode } from '@/shared/product-models/model-queries'
import { RetryMessage } from '@/shared/retry-message'
import { groupByColor } from '@/shared/stock/group-by-color'
import { PiecesGroup } from '@/shared/stock/pieces-group'
import { StockModelPicker } from '@/shared/stock/stock-model-picker'
import { listModelItems } from '@/shared/stock/stock-queries'
import { readTypedPieces } from '@/shared/stock/typed-pieces'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

const texts = messages.delivery

type SentModelsProps = {
  originId: string
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function SentModels({ originId, value, error, onChange }: SentModelsProps) {
  const typed = readTypedPieces(value)
  const write = (next: typeof typed) => onChange(JSON.stringify(next))
  const client = useClient()
  const queryClient = useQueryClient()

  function remove(id: string) {
    const { [id]: _removed, ...rest } = typed
    write(rest)
  }

  const fillAll = useMutation({
    mutationFn: () =>
      Promise.all(
        Object.keys(typed).map(async (modelId) => {
          const items = await queryClient.fetchQuery(
            modelItemsQuery(client, modelId, originId),
          )
          return [modelId, everythingLeft(items)] as const
        }),
      ),
    onSuccess: (filled) => write(Object.fromEntries(filled)),
  })

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {Object.entries(typed).map(([modelId, pieces]) => (
        <SentModel
          key={modelId}
          modelId={modelId}
          originId={originId}
          typed={pieces}
          onChange={(next) => write({ ...typed, [modelId]: next })}
          onRemove={() => remove(modelId)}
        />
      ))}
      {Object.keys(typed).length > 1 ? (
        <Button
          variant="outline"
          className="self-start"
          pending={fillAll.isPending}
          onClick={() => fillAll.mutate()}
        >
          {texts.sendEverything}
        </Button>
      ) : null}
      <FormError error={fillAll.error} />
      <StockModelPicker
        modelId=""
        label={Object.keys(typed).length > 0 ? texts.addModel : messages.cutting.code}
        inStockAt={originId}
        error={error}
        picked={Object.keys(typed)}
        onPick={(id) => (typed[id] ? remove(id) : write({ ...typed, [id]: {} }))}
      />
    </div>
  )
}

function modelItemsQuery(client: AppClient, modelId: string, originId: string) {
  return queryOptions({
    queryKey: ['stock', 'items', modelId, originId],
    queryFn: () => listModelItems(client, modelId, originId),
  })
}

function everythingLeft(items: { id: string; quantity: number }[]) {
  return Object.fromEntries(
    items
      .filter(({ quantity }) => quantity > 0)
      .map(({ id, quantity }) => [id, String(quantity)]),
  )
}

type SentModelProps = {
  modelId: string
  originId: string
  typed: Record<string, string>
  onChange: (typed: Record<string, string>) => void
  onRemove: () => void
}

function SentModel({ modelId, originId, typed, onChange, onRemove }: SentModelProps) {
  const client = useClient()
  const model = useQuery({
    queryKey: ['product_models', 'chosen', modelId],
    queryFn: () => getModelCode(client, modelId),
  })
  const items = useQuery(modelItemsQuery(client, modelId, originId))
  const code = model.data?.code ?? messages.cutting.code
  const kept = (items.data ?? []).filter(({ id, quantity }) => quantity > 0 || typed[id])

  function hintOf(itemId: string, quantity: number) {
    const amount = formatNumber(quantity)
    return Number(typed[itemId]) > quantity
      ? { error: texts.onlyHas.replace('{amount}', amount) }
      : { hint: texts.available.replace('{amount}', amount) }
  }

  return (
    <section
      aria-label={code}
      className="flex min-w-0 flex-col items-start gap-4 border-t pt-5"
    >
      <h2 className="title max-w-full break-words text-2xl">{code}</h2>
      {items.isError && !items.data ? (
        <RetryMessage error={items.error} onRetry={() => items.refetch()} />
      ) : null}
      {items.isPending ? <Loading /> : null}
      {groupByColor(kept).map(({ id, name, sizes }) => (
        <PiecesGroup
          key={id}
          name={name}
          sizes={sizes.map(({ itemId, name: size, quantity }) => ({
            id: itemId,
            name: size,
            ...hintOf(itemId, quantity),
          }))}
          typed={typed}
          onChange={onChange}
        />
      ))}
      <span className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onChange(everythingLeft(kept))}
        >
          {texts.sendAll}
        </Button>
        <Button variant="outline" size="sm" onClick={onRemove}>
          <X aria-hidden className="size-5" />
          {messages.cutting.removeFabric.replace('{name}', code)}
        </Button>
      </span>
    </section>
  )
}
