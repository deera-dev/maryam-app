import { Link } from '@tanstack/react-router'
import { formatQuantity } from '@/shared/fabrics/fabric-names'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import type { ProductModel } from './model-requests'

const texts = messages.productModel

export function ResultLines({ results }: Pick<ProductModel, 'results'>) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-2xl">{messages.cutting.results}</h2>
      <ul aria-label={messages.cutting.results} className="panel overflow-hidden px-4">
        {results.map(({ id, name, quantity, sizes }) => (
          <li key={id} className="flex flex-col gap-1 border-b py-3 last:border-b-0">
            <span className="flex flex-wrap justify-between gap-x-4">
              <span className="min-w-0 break-words font-bold">{name}</span>
              <span className="font-bold">
                {messages.cutting.pieces.replace('{amount}', formatNumber(quantity))}
              </span>
            </span>
            <span className="break-words text-muted-foreground">
              {sizes
                .map((size) => `${size.name} ${formatNumber(size.quantity)}`)
                .join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function UsageLines({ usages }: Pick<ProductModel, 'usages'>) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-2xl">{texts.fabricUsed}</h2>
      <ul aria-label={texts.fabricUsed} className="panel overflow-hidden px-4">
        {usages.map((usage) => (
          <li key={usage.id} className="border-b last:border-b-0">
            <Link
              to="/purchases/$purchaseId"
              params={{ purchaseId: usage.purchase_id }}
              className={rowClasses}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="break-words font-bold">
                  {[usage.name, usage.detail].join(' · ')}
                </span>
                <span className="font-semibold">
                  {formatQuantity(usage.quantity, usage.unit)}
                </span>
                <span className="break-words text-muted-foreground">
                  {[
                    usage.code,
                    usage.total_price === null ? null : formatRupiah(usage.total_price),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
