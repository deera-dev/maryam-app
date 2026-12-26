import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

const texts = messages.list

type Named = { id: string; name: string }

function move(rows: Named[], index: number, step: 1 | -1) {
  const next = [...rows]
  next.splice(index + step, 0, ...next.splice(index, 1))
  return next
}

type OrderListProps = {
  label: string
  empty: string
  queryKey: string[]
  load: () => Promise<Named[]>
  save: (ids: string[]) => Promise<unknown>
}

export function OrderList({ label, empty, queryKey, load, save }: OrderListProps) {
  const queryClient = useQueryClient()
  const orderKey = [...queryKey, 'order']
  const rows = useQuery<Named[]>({ queryKey: orderKey, queryFn: load })
  const order = useMutation({
    mutationFn: (next: Named[]) => save(next.map(({ id }) => id)),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: orderKey })
      queryClient.setQueryData(orderKey, next)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })

  if (rows.data === undefined) {
    return rows.isError ? (
      <RetryMessage error={rows.error} onRetry={() => rows.refetch()} />
    ) : (
      <Loading />
    )
  }
  if (rows.data.length === 0) return <p>{empty}</p>

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <FormError error={order.error} />
      <ol aria-label={label} className="panel px-4">
        {rows.data.map(({ id, name }, index, all) => (
          <li
            key={id}
            className="flex min-h-18 items-center gap-2 border-b py-2 last:border-b-0"
          >
            <span className="min-w-0 flex-1 break-words font-bold text-lg">{name}</span>
            <Button
              variant="outline"
              className="w-14 px-0"
              aria-label={texts.up.replace('{name}', name)}
              disabled={index === 0 || order.isPending}
              onClick={() => order.mutate(move(all, index, -1))}
            >
              <ArrowUp aria-hidden className="size-5" />
            </Button>
            <Button
              variant="outline"
              className="w-14 px-0"
              aria-label={texts.down.replace('{name}', name)}
              disabled={index === all.length - 1 || order.isPending}
              onClick={() => order.mutate(move(all, index, 1))}
            >
              <ArrowDown aria-hidden className="size-5" />
            </Button>
          </li>
        ))}
      </ol>
    </div>
  )
}
