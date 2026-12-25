import { Link } from '@tanstack/react-router'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ProductPhoto } from '@/shared/product-models/product-photo'
import { formatPieces } from '@/shared/stock/stock-lines'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { ProductRow } from './product-requests'

const texts = messages.product

function describePrices({ sizes }: ProductRow) {
  const prices = sizes.flatMap(({ price }) => (price === null ? [] : [price]))
  if (prices.length === 0) return null
  const lowest = Math.min(...prices)
  const text = formatRupiah(lowest)
  return lowest === Math.max(...prices) ? text : texts.fromPrice.replace('{price}', text)
}

function StockBadge({ product }: { product: ProductRow }) {
  if (product.status === 'voided') return <StatusBadge status="voided" />
  if (product.status === 'archived') {
    return <StatusBadge status="draft" label={messages.settings.status.archived} />
  }
  if (product.level === null) return null
  if (product.level === 'in_stock') {
    return <StatusBadge status="done" label={formatPieces(product.quantity ?? 0)} />
  }
  return (
    <StatusBadge
      status={product.level === 'used_up' ? 'voided' : 'draft'}
      label={texts.levels[product.level]}
    />
  )
}

export function ProductTile({ product }: { product: ProductRow }) {
  const code = [product.code, product.period_label].filter(Boolean).join(' · ')
  const price = describePrices(product)
  return (
    <Link
      to="/products/$modelId"
      params={{ modelId: product.id }}
      className="panel press flex w-full min-w-0 flex-col overflow-hidden outline-none focus-visible:ring-[3px] focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <ProductPhoto
        code={code}
        path={product.photo_path}
        width="small"
        className="aspect-square w-full"
      />
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5 p-3.5">
        {product.photo_path ? (
          <span className="max-w-full break-words font-bold text-lg leading-tight tracking-tight">
            {code}
          </span>
        ) : null}
        <StockBadge product={product} />
        <span className="max-w-full break-words text-muted-foreground leading-snug">
          {product.sizes.map(({ name }) => name).join(' · ')}
        </span>
        {price ? <span className="font-bold">{price}</span> : null}
        {product.level === null ? (
          <span>{texts.cut.replace('{pieces}', formatPieces(product.pieces))}</span>
        ) : null}
        {product.places.length > 0 ? (
          <span className="mt-auto flex w-full flex-col gap-1 border-t pt-2">
            {product.places.map(({ id, name, quantity }) => (
              <span key={id} className="flex items-baseline justify-between gap-2">
                <span className="min-w-0 break-words leading-snug">{name}</span>{' '}
                <span className="font-bold">{formatNumber(quantity)}</span>
              </span>
            ))}
          </span>
        ) : null}
      </span>
    </Link>
  )
}
