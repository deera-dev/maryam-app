import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatQuantity } from '@/shared/fabrics/fabric-names'
import { describeFabricPrice } from '@/shared/fabrics/fabric-price'
import { type FabricUnit, getFabricStock } from '@/shared/fabrics/fabric-queries'
import { formatRupiah } from '@/shared/format'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { getFabricCapital } from './fabric-requests'

const texts = messages.fabric

type FabricStockProps = { fabricId: string; unit: FabricUnit }

export function FabricStock({ fabricId, unit }: FabricStockProps) {
  const client = useClient()
  const stock = useQuery({
    queryKey: ['fabrics', 'stock', fabricId],
    queryFn: () => getFabricStock(client, fabricId),
  })

  if (stock.data === undefined) {
    return stock.isError ? (
      <RetryMessage error={stock.error} onRetry={() => stock.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  const shown = stock.data.filter(
    ({ archived_at, color_name, remaining }) =>
      remaining > 0 || (archived_at === null && color_name !== texts.unknownColor),
  )
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <ul aria-label={texts.stock} className="panel px-4">
        {shown.map(({ colorway_id, code, color_name, remaining, ...price }) => (
          <li
            key={colorway_id}
            className="flex min-h-14 items-center justify-between gap-4 border-b py-3 last:border-b-0"
          >
            <span className="flex min-w-0 flex-col">
              <span className="break-words font-semibold">
                {[code, color_name].filter(Boolean).join(' · ')}
              </span>
              <span className="break-words text-muted-foreground">
                {describeFabricPrice(price, unit)}
              </span>
            </span>
            <span className="shrink-0 font-bold text-lg">
              {formatQuantity(remaining, unit)}
            </span>
          </li>
        ))}
      </ul>
      <FabricCapital fabricId={fabricId} />
    </div>
  )
}

function FabricCapital({ fabricId }: { fabricId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const capital = useQuery({
    queryKey: ['fabrics', 'capital', brand.id, fabricId],
    queryFn: () => getFabricCapital(client, brand.id, fabricId),
  })

  if (!capital.data) return null
  const parts = Object.entries(texts.capitalParts) as [
    keyof typeof texts.capitalParts,
    string,
  ][]
  return (
    <section aria-labelledby="capital" className="flex flex-col gap-2">
      <h2 id="capital" className="title text-2xl">
        {texts.capital}
      </h2>
      <dl className="panel px-4 py-2">
        {parts.map(([part, label]) => (
          <div key={part} className="flex flex-wrap justify-between gap-x-4 py-1">
            <dt>{label}</dt>
            <dd className="font-bold">{formatRupiah(capital.data?.[part] ?? 0)}</dd>
          </div>
        ))}
      </dl>
      {capital.data.unpriced > 0 ? (
        <p className="text-muted-foreground">
          {texts.capitalUnpriced.replace('{amount}', String(capital.data.unpriced))}
        </p>
      ) : null}
    </section>
  )
}
