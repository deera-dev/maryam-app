import { Link } from '@tanstack/react-router'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { PhotoSheet } from './photo-sheet'
import type { Product } from './product-requests'
import { priceReaders } from './product-roles'

const texts = messages.product

export function ProductFacts({ product }: { product: Product }) {
  const { brand } = useCurrentStaff()
  const seesPrices = holdsRole(brand, priceReaders) || product.can_edit_prices
  if (!seesPrices) {
    return product.photo_path ? <PhotoSheet product={product} /> : null
  }
  return (
    <div className="panel flex max-w-xl items-start gap-4 p-4">
      <PhotoSheet product={product} />
      <section aria-labelledby="prices" className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 id="prices" className="font-semibold text-muted-foreground">
          {texts.prices}
        </h2>
        <dl className="flex flex-col gap-2">
          {product.prices.map(({ id, name, price }) => (
            <div
              key={id}
              className="flex flex-wrap items-baseline justify-between gap-x-3"
            >
              <dt className="min-w-0 break-words">{name}</dt>
              <dd
                className={price === null ? 'text-muted-foreground' : 'font-bold text-lg'}
              >
                {price === null ? texts.noPrice : formatRupiah(price)}
              </dd>
            </div>
          ))}
        </dl>
        {product.can_edit_prices ? (
          <Button asChild variant="outline" size="sm" className="mt-1 self-start">
            <Link to="/products/$modelId/prices" params={{ modelId: product.id }}>
              {texts.editPrices}
            </Link>
          </Button>
        ) : null}
      </section>
    </div>
  )
}
