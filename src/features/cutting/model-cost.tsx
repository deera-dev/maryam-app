import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { TotalPanel } from '@/shared/ui/total-panel'
import type { ProductModelCost } from './model-requests'

const texts = messages.productModelCost

export function ModelCost({ cost }: { cost: ProductModelCost }) {
  const pieces = messages.cutting.pieces.replace('{amount}', formatNumber(cost.pieces))
  const lines = [
    [texts.fabric, formatRupiah(cost.fabric_cost)],
    [texts.supply, formatRupiah(cost.supply_cost)],
    [texts.total, formatRupiah(cost.total_cost)],
    [messages.cutting.results, pieces],
  ]

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <TotalPanel label={texts.perPiece} total={formatRupiah(cost.unit_cost)} />
      <dl className="panel px-4 py-2">
        {lines.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-4 py-1">
            <dt>{label}</dt>
            <dd className="font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground">{texts.missing}</p>
    </div>
  )
}
