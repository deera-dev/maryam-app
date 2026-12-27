import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { type ListedCost, listProductCosts } from './cost-requests'
import { costFile, costTable, nameGaps, nameOfCost } from './cost-table'
import { CostStatusBadge } from './model-cost'

const texts = messages.productModelCost
const filters = [
  {
    id: 'statuses' as const,
    label: messages.settings.statusLabel,
    options: toOptions(texts.statuses),
  },
  {
    id: 'complete' as const,
    label: texts.complete,
    options: toOptions(texts.completeness),
  },
  { id: 'losses' as const, label: texts.rejected, options: toOptions(texts.withLoss) },
  { id: 'dates' as const, label: messages.cutting.date, options: [], isDates: true },
]

export function CostsPage() {
  return (
    <RoleOnly title={texts.title} roles="cost">
      <CostList />
    </RoleOnly>
  )
}

function CostList() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <ListScreen
      key={brand.id}
      screen="product-costs"
      icon="coins"
      title={texts.title}
      searchLabel={messages.stock.searchCode}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['product_costs', brand.id]}
      loadPage={(page) => listProductCosts(client, brand.id, page)}
      empty={texts.empty}
      tools={
        managesBrand(brand) ? (
          <>
            <Button asChild variant="outline" size="sm">
              <Link to="/products/costs/fill">{messages.costSheet.title}</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/settings/standard-costs" state={{ comesBack: true }}>
                {messages.standardCost.title}
              </Link>
            </Button>
          </>
        ) : null
      }
      file={costFile}
      table={{
        ...costTable,
        badge: ({ status }) => <CostStatusBadge status={status} />,
      }}
    >
      {(cost) => <CostRow cost={cost} />}
    </ListScreen>
  )
}

function CostRow({ cost }: { cost: ListedCost }) {
  const { status, pieces, rejected, reject_loss, gaps, cost_so_far } = cost
  return (
    <Link
      to="/products/$modelId"
      params={{ modelId: cost.id }}
      search={{ tab: 'cost' }}
      className={rowClasses}
    >
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <span className="break-words font-bold text-lg leading-tight">
          {nameOfCost(cost)}
        </span>
        <span className="break-words text-muted-foreground">
          {joinFacts([
            pieces > 0 && formatPieces(pieces),
            rejected > 0 &&
              texts.rejectedPieces.replace('{amount}', formatPieces(rejected)),
            reject_loss !== null &&
              reject_loss > 0 &&
              `${texts.rejectLoss} ${formatRupiah(reject_loss)}`,
            gaps.length > 0 &&
              texts.notRecordedYet.replace('{names}', nameGaps(gaps)).replace(/\.$/, ''),
          ])}
        </span>
        <CostStatusBadge status={status} />
      </span>
      <span className="flex shrink-0 flex-col items-end leading-tight">
        <span className="title text-xl">
          {cost_so_far === null ? texts.incomplete : formatRupiah(cost_so_far)}
        </span>
        <span className="text-muted-foreground">
          {gaps.length > 0 ? texts.incomplete : texts.unit}
        </span>
      </span>
    </Link>
  )
}
