import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { ProductModelCost } from './model-requests'

const texts = messages.productModelCost

export function ModelCost({ cost }: { cost: ProductModelCost }) {
  const lines = [
    [texts.fabric, formatRupiah(cost.fabric_cost)],
    [texts.supply, formatRupiah(cost.supply_cost)],
    [texts.total, formatRupiah(cost.total_cost)],
    [messages.cutting.results, messages.cutting.pieces],
  ] as const

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <div>
        <p className="text-muted-foreground">{texts.perPiece}</p>
        <p className="font-extrabold text-2xl">{formatRupiah(cost.unit_cost)}</p>
      </div>
      <dl>
        {lines.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-4 py-1">
            <dt>{label}</dt>
            <dd className="font-bold">
              {value.replace('{amount}', formatNumber(cost.pieces))}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground">{texts.missing}</p>
    </div>
  )
}
