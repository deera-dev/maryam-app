import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { listSizes, orderSizes } from './master-requests'

const texts = messages.size

type Size = { id: string; name: string }

function move(sizes: Size[], index: number, step: 1 | -1) {
  const next = [...sizes]
  next.splice(index + step, 0, ...next.splice(index, 1))
  return next
}

export function SizeOrderPage() {
  return (
    <RoleOnly title={texts.order}>
      <ScreenMessage
        title={texts.order}
        body={texts.orderHint}
        back={<BackLink to="/settings/sizes">{texts.title}</BackLink>}
      >
        <SizeOrder />
      </ScreenMessage>
    </RoleOnly>
  )
}

function SizeOrder() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const queryKey = ['sizes', 'order', brand.id]
  const sizes = useQuery<Size[]>({
    queryKey,
    queryFn: () =>
      listSizes(client, brand.id, {
        search: '',
        sort: 'place',
        chosen: { statuses: [] },
        after_id: undefined,
        page_size: 100,
      }),
  })
  const order = useMutation({
    mutationFn: (next: Size[]) =>
      orderSizes(
        client,
        brand.id,
        next.map(({ id }) => id),
      ),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, next)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['sizes'] }),
  })

  if (sizes.data === undefined) {
    return sizes.isError ? (
      <RetryMessage error={sizes.error} onRetry={() => sizes.refetch()} />
    ) : (
      <Loading />
    )
  }
  if (sizes.data.length === 0) return <p>{texts.empty}</p>

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <FormError error={order.error} />
      <ol aria-label={texts.order} className="panel px-4">
        {sizes.data.map(({ id, name }, index, all) => (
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
