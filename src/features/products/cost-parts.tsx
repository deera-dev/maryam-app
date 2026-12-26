import { Link, type LinkProps } from '@tanstack/react-router'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { ProductCosts } from './cost-requests'
import { finishingReaders, sewingReaders } from './cost-roles'

const texts = messages.productModelCost

type Part = {
  id: string
  name: string
  amount: number
  link?: Pick<LinkProps, 'to' | 'params'> | undefined
  detail?: string
}

type CostPartsProps = { modelId: string; cost: ProductCosts }

function describeTasks({ finishing_tasks }: ProductCosts) {
  return finishing_tasks
    .map(({ name, amount }) => `${name} ${formatNumber(amount)}`)
    .join(' · ')
}

export function CostParts({ modelId, cost }: CostPartsProps) {
  const { brand } = useCurrentStaff()
  const divisor = cost.status === 'final' ? cost.passed : cost.pieces
  const params = { modelId }
  const parts: Part[] = [
    { id: 'fabric', name: texts.fabric, amount: cost.fabric_cost },
    { id: 'supply', name: texts.supply, amount: cost.supply_cost },
    {
      id: 'sewing',
      name: texts.sewing,
      amount: cost.sewing_cost,
      link: holdsRole(brand, sewingReaders)
        ? { to: '/sewing/$modelId', params }
        : undefined,
    },
    { id: 'lining', name: texts.lining, amount: cost.lining_cost },
    { id: 'embroidery', name: texts.embroidery, amount: cost.embroidery_cost },
    {
      id: 'finishing',
      name: texts.finishing,
      amount: cost.finishing_cost,
      detail: describeTasks(cost),
      link: holdsRole(brand, finishingReaders)
        ? { to: '/finishing/$modelId', params }
        : undefined,
    },
    { id: 'total', name: texts.total, amount: cost.total_cost },
  ]

  return (
    <dl aria-label={texts.parts} className="panel w-full px-4">
      {parts.map(({ id, name, amount, link, detail }) => (
        <div
          key={id}
          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b py-3 last:border-b-0 last:font-bold"
        >
          <dt className="min-w-0">
            {link && amount > 0 ? (
              <Link
                {...link}
                aria-label={texts.openPart.replace('{name}', name)}
                className="font-semibold text-primary underline underline-offset-4"
              >
                {name}
              </Link>
            ) : (
              name
            )}
          </dt>
          <dd className="font-bold">{formatRupiah(amount)}</dd>
          {amount > 0 && divisor > 0 ? (
            <dd className="flex w-full flex-wrap justify-between gap-x-4 font-normal text-muted-foreground">
              <span className="min-w-0 break-words">{detail}</span>
              <span className="ml-auto">
                {texts.each.replace(
                  '{amount}',
                  formatRupiah(Math.round(amount / divisor)),
                )}
              </span>
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  )
}
