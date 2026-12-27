import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import { getMinimums } from './stock-requests'

const texts = messages.productMinimum

export function ProductMinimums({ modelId }: { modelId: string }) {
  const client = useClient()
  const { data = [] } = useQuery({
    queryKey: ['stock', 'minimums', modelId],
    queryFn: () => getMinimums(client, modelId),
  })
  const watched = data.filter(({ minimum_quantity }) => minimum_quantity !== null)
  if (watched.length === 0) return null

  return (
    <section
      aria-labelledby="minimums"
      className="panel flex max-w-xl flex-col gap-2 px-4 py-3"
    >
      <h2 id="minimums" className="font-semibold text-muted-foreground">
        {texts.short}
      </h2>
      <ul aria-labelledby="minimums">
        {watched.map((size) => (
          <li
            key={size.size_id}
            className="flex min-h-12 items-center gap-3 border-b py-1 last:border-b-0"
          >
            <span className="min-w-0 flex-1 break-words">{size.size_name}</span>
            {size.is_low ? (
              <StatusBadge status="pending" label={messages.product.levels.low} />
            ) : null}
            <span className="font-bold text-lg">
              {formatNumber(size.minimum_quantity ?? 0)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
