import { Link } from '@tanstack/react-router'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { type CostLine, costLines } from './cost-lines'
import type { ProductCosts } from './cost-requests'

const texts = messages.productModelCost
const linkClasses = 'font-semibold text-primary underline underline-offset-4'

type CostBreakdownProps = { modelId: string; cost: ProductCosts }

export function CostBreakdown({ modelId, cost }: CostBreakdownProps) {
  const { brand } = useCurrentStaff()

  return (
    <section className="flex w-full flex-col gap-2">
      <h2 className="title text-2xl">{texts.eachPiece}</h2>
      <dl aria-label={texts.eachPiece} className="panel w-full px-4">
        {costLines(cost, modelId, brand).map((line) => (
          <Line key={line.id} line={line} />
        ))}
      </dl>
    </section>
  )
}

function Line({ line }: { line: CostLine }) {
  const { name, amount, gap, detail, source, isTotal } = line
  return (
    <div
      className={cn(
        'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b py-3 last:border-b-0',
        isTotal && 'font-bold text-lg',
      )}
    >
      <dt className="min-w-0 break-words">
        {source && !gap ? (
          <Link
            {...source}
            aria-label={texts.openPart.replace('{name}', name)}
            className={linkClasses}
          >
            {name}
          </Link>
        ) : (
          name
        )}
      </dt>
      {gap ? (
        <dd className="flex flex-wrap gap-x-3">
          <span className={amount ? 'font-bold' : 'text-muted-foreground'}>
            {amount ? formatRupiah(amount) : texts.notRecorded}
          </span>
          {source ? (
            <Link
              {...source}
              aria-label={texts.fillPart.replace('{name}', name)}
              className={linkClasses}
            >
              {texts.fill}
            </Link>
          ) : null}
        </dd>
      ) : (
        <dd className="font-bold">
          {amount === null ? texts.incomplete : formatRupiah(amount)}
        </dd>
      )}
      {detail && !gap ? (
        <dd className="w-full break-words text-muted-foreground">{detail}</dd>
      ) : null}
    </div>
  )
}
