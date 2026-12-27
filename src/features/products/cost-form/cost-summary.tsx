import { cn } from '@/shared/cn'
import { type StaffBrand, useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { costLines } from '../cost-lines'
import type { ProductCosts } from '../cost-requests'
import { nameGaps } from '../cost-table'

const texts = messages.costForm

function summaryLines(cost: ProductCosts, modelId: string, brand: StaffBrand) {
  const { gaps, cost_so_far } = cost
  const lines = costLines(cost, modelId, brand)
  if (gaps.length === 0) return lines
  const last = lines.findIndex(({ isTotal }) => isTotal)
  return [
    ...lines.slice(0, last),
    {
      id: 'so_far',
      name: messages.productModelCost.soFar,
      amount: cost_so_far ?? 0,
      gap: undefined,
      isTotal: true,
    },
  ]
}

type CostSummaryProps = { modelId: string; cost: ProductCosts }

export function CostSummary({ modelId, cost }: CostSummaryProps) {
  const { brand } = useCurrentStaff()
  return (
    <section
      aria-label={texts.summary}
      className="panel flex flex-col gap-2 px-5 py-5 lg:sticky lg:top-6"
    >
      <h2 className="title text-2xl">{texts.summary}</h2>
      <dl>
        {summaryLines(cost, modelId, brand).map(({ id, name, amount, gap, isTotal }) => (
          <div
            key={id}
            className={cn(
              'flex flex-wrap items-baseline justify-between gap-x-4 border-b py-2 last:border-b-0',
              isTotal && 'font-bold text-lg',
            )}
          >
            <dt className="min-w-0 break-words">{name}</dt>
            <dd className={cn(gap && !amount ? 'text-muted-foreground' : 'font-bold')}>
              {(gap && !amount) || amount === null ? texts.empty : formatRupiah(amount)}
            </dd>
          </div>
        ))}
      </dl>
      {cost.gaps.length > 0 ? (
        <p className="font-semibold">
          {texts.missing.replace('{names}', nameGaps(cost.gaps))}
        </p>
      ) : null}
    </section>
  )
}
