import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { formatNumber } from '@/shared/format'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { getModelCode } from '@/shared/product-models/model-queries'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { CodeAmounts } from './code-amounts'
import { groupByColor } from './group-by-color'
import { PiecesGroup } from './pieces-group'
import { everythingLeft, type ItemsQuery, takeEverything } from './take-everything'
import { countPieces, readTypedPieces } from './typed-pieces'

const texts = messages.delivery

export type PickModels = {
  label: string
  picked: string[]
  onPick: (modelId: string) => void
}

type GoodsByModelProps = {
  value: string
  onChange: (value: string) => void
  itemsQuery: (modelId: string) => ItemsQuery
  fillText: string
  fillAllText: string
  asked?: string[]
  children: (pick: PickModels) => ReactNode
}

export function GoodsByModel(props: GoodsByModelProps) {
  const { value, onChange, itemsQuery, fillText, fillAllText, children } = props
  const { asked = [] } = props
  const typed = readTypedPieces(value)
  const write = (next: typeof typed) => onChange(JSON.stringify(next))
  const queryClient = useQueryClient()

  function remove(id: string) {
    const { [id]: _removed, ...rest } = typed
    write(rest)
  }

  const missing = asked.filter((id) => !typed[id])
  const fill = useMutation({
    mutationFn: (modelIds: string[]) => takeEverything(queryClient, modelIds, itemsQuery),
    onSuccess: (filled) => write({ ...typed, ...filled }),
  })

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {Object.keys(typed).length > 0 ? (
        <div className="panel flex flex-col px-4">
          {Object.entries(typed).map(([modelId, pieces]) => (
            <ModelGoods
              key={modelId}
              modelId={modelId}
              itemsQuery={itemsQuery(modelId)}
              fillText={fillText}
              typed={pieces}
              onChange={(next) => write({ ...typed, [modelId]: next })}
              onRemove={() => remove(modelId)}
            />
          ))}
        </div>
      ) : null}
      {Object.keys(typed).length > 1 ? (
        <Button
          variant="outline"
          className="self-start"
          pending={fill.isPending}
          onClick={() => fill.mutate(Object.keys(typed))}
        >
          {fillAllText}
        </Button>
      ) : null}
      {missing.length > 0 ? (
        <Button
          variant="outline"
          className="self-start"
          pending={fill.isPending}
          onClick={() => fill.mutate(missing)}
        >
          {messages.production.addAsked.replace('{amount}', formatNumber(missing.length))}
        </Button>
      ) : null}
      <FormError error={fill.error} />
      {children({
        label: Object.keys(typed).length > 0 ? texts.addModel : messages.cutting.code,
        picked: Object.keys(typed),
        onPick: (id) => (typed[id] ? remove(id) : write({ ...typed, [id]: {} })),
      })}
    </div>
  )
}

function addAmounts(typed: Record<string, string>) {
  return Object.values(typed).reduce((sum, amount) => sum + (countPieces(amount) || 0), 0)
}

type ModelGoodsProps = {
  modelId: string
  itemsQuery: ItemsQuery
  fillText: string
  typed: Record<string, string>
  onChange: (typed: Record<string, string>) => void
  onRemove: () => void
}

function ModelGoods(props: ModelGoodsProps) {
  const { modelId, itemsQuery, fillText, typed, onChange, onRemove } = props
  const client = useClient()
  const model = useQuery({
    queryKey: ['product_models', 'chosen', modelId],
    queryFn: () => getModelCode(client, modelId),
  })
  const items = useQuery(itemsQuery)
  const code = model.data?.code ?? messages.cutting.code
  const [isEmpty] = useState(Object.values(typed).every((amount) => amount === ''))
  const kept = (items.data ?? []).filter(({ id, quantity }) => quantity > 0 || typed[id])
  const available = kept.reduce((sum, { quantity }) => sum + quantity, 0)
  const isOver = kept.some(({ id, quantity }) => Number(typed[id]) > quantity)

  function hintOf(itemId: string, quantity: number) {
    const amount = formatNumber(quantity)
    return Number(typed[itemId]) > quantity
      ? { error: texts.onlyHas.replace('{amount}', amount) }
      : { hint: texts.available.replace('{amount}', amount) }
  }

  return (
    <CodeAmounts
      code={code}
      detail={
        items.data ? texts.available.replace('{amount}', formatNumber(available)) : ''
      }
      error={isOver ? texts.moreThanStock : undefined}
      total={addAmounts(typed)}
      isOpenAtFirst={isEmpty}
    >
      {items.isError && !items.data ? (
        <RetryMessage error={items.error} onRetry={() => items.refetch()} />
      ) : null}
      {items.isPending ? <Loading /> : null}
      {items.data && kept.length === 0 ? (
        <p className="text-muted-foreground">{messages.production.noneHere}</p>
      ) : null}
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
          {fillText}
        </Button>
        <Button variant="outline" size="sm" onClick={onRemove}>
          <X aria-hidden className="size-5" />
          {messages.cutting.removeFabric.replace('{name}', code)}
        </Button>
      </span>
    </CodeAmounts>
  )
}
