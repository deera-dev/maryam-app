import { Link } from '@tanstack/react-router'
import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { ProductModelRow } from '@/shared/product-models/model-queries'
import { rowClasses } from '@/shared/records/record-row'
import { StatusBadge } from '@/shared/ui/status-badge'

const texts = messages.productModel

export function ModelRow({ model }: { model: ProductModelRow }) {
  const facts = [
    model.main_fabric_name,
    model.cutter_name,
    formatDay(model.cut_on),
    model.unit_cost === null
      ? null
      : texts.unitCost.replace('{price}', formatRupiah(model.unit_cost)),
  ]
  return (
    <Link to="/models/$modelId" params={{ modelId: model.id }} className={rowClasses}>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-x-2">
          <span className="break-words font-bold text-lg">{model.code}</span>
          {model.period_label ? (
            <span className="text-muted-foreground">
              <span className="sr-only">{texts.period} </span>
              {model.period_label}
            </span>
          ) : null}
        </span>
        <span className="font-semibold">
          {messages.cutting.pieces.replace('{amount}', formatNumber(model.pieces))}
        </span>
        <span className="break-words text-muted-foreground">
          {facts.filter(Boolean).join(' · ')}
        </span>
      </span>
      {model.status === 'voided' ? <StatusBadge status="voided" /> : null}
      {model.status === 'archived' ? (
        <StatusBadge status="draft" label={messages.settings.status.archived} />
      ) : null}
    </Link>
  )
}
