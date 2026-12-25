import { Link } from '@tanstack/react-router'
import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { ProductModelRow } from '@/shared/product-models/model-queries'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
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
      <RecordRow
        name={[model.code, model.period_label].filter(Boolean).join(' · ')}
        detail={facts.filter(Boolean).join(' · ')}
        amount={{
          value: formatNumber(model.pieces),
          unit: messages.supply.units.piece.toLowerCase(),
        }}
        archived={model.status === 'archived'}
        badge={model.status === 'voided' ? <StatusBadge status="voided" /> : null}
      />
    </Link>
  )
}
