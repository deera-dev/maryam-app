import { formatNumber } from '@/shared/format'
import { EmptyList } from '@/shared/list/empty-list'
import { messages } from '@/shared/messages'
import { formatPieces, formatSets } from '@/shared/stock/stock-lines'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { StockPlace } from './stock-requests'

const texts = messages.stock

export function StockPlaces({ places }: { places: StockPlace[] }) {
  if (places.length === 0) return <EmptyList icon="gown">{texts.nowhere}</EmptyList>
  return (
    <div className="flex max-w-xl flex-col gap-6">
      {places.map((place) => (
        <section
          key={place.id}
          aria-labelledby={`place-${place.id}`}
          className="flex flex-col gap-2"
        >
          <h2 id={`place-${place.id}`} className="title text-2xl">
            {place.name}
          </h2>
          <p className="font-semibold text-muted-foreground">
            {`${formatPieces(place.quantity)} · ${formatSets(place.set_count)}`}
          </p>
          {place.sizes.map((size) => (
            <SizeStock key={size.id} size={size} />
          ))}
        </section>
      ))}
    </div>
  )
}

function SizeStock({ size }: { size: StockPlace['sizes'][number] }) {
  return (
    <div className="panel px-4 py-3">
      <h3 className="flex flex-wrap justify-between gap-x-4 font-bold text-lg">
        <span>{size.name}</span>
        <span>{formatSets(size.set_count)}</span>
      </h3>
      <ul aria-label={size.name}>
        {size.colors.map(({ id, name, quantity, is_missing }) => (
          <li
            key={id}
            className="flex min-h-12 items-center gap-3 border-b py-1 last:border-b-0"
          >
            <span className="min-w-0 flex-1 break-words">{name}</span>
            {is_missing ? <StatusBadge status="voided" label={texts.missing} /> : null}
            <span className="font-bold text-lg">{formatNumber(quantity)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
