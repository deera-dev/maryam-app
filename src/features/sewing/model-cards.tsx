import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { pageSize } from '@/shared/list/use-rows'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { listCards } from './card-requests'
import { SewingCardRow } from './card-row'
import type { ModelToSew } from './model-requests'
import { sewingStaff } from './sewing-roles'

const texts = messages.sewing
const noFilters = { dates: [], statuses: [], workers: [], workshops: [] }

export function ModelCards({ model }: { model: ModelToSew }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const canIssue = holdsRole(brand, sewingStaff)
  const uncarded = model.sizes.reduce((sum, { remaining }) => sum + remaining, 0)
  const hasCards = model.at_sewers + model.handed_in > 0
  const counts = [
    [texts.cut, model.pieces],
    [texts.notCarded, uncarded],
    [texts.withSewers, model.at_sewers],
    [texts.back, model.handed_in],
  ] as const

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <dl className="panel grid grid-cols-2 gap-x-4 gap-y-3 p-4">
        {counts.map(([label, amount]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-bold text-2xl">{formatNumber(amount)}</dd>
          </div>
        ))}
      </dl>
      {(canIssue && uncarded > 0) || hasCards ? (
        <div className="flex flex-wrap gap-3">
          {canIssue && uncarded > 0 ? (
            <Button asChild>
              <Link to="/sewing/$modelId/new" params={{ modelId: model.id }}>
                {messages.issueCards.title}
              </Link>
            </Button>
          ) : null}
          {canIssue && model.at_sewers > 0 ? (
            <Button asChild variant="outline">
              <Link to="/print/sewing-cards" search={{ model: model.id }}>
                {messages.sewingCard.print}
              </Link>
            </Button>
          ) : null}
          {hasCards ? (
            <Button asChild variant="outline">
              <Link to="/print/production/$modelId" params={{ modelId: model.id }}>
                {messages.productionReceipt.open}
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}
      <RecordRows
        label={messages.sewingCard.title}
        empty={texts.noCards}
        queryKey={['sewing_cards', 'cards', brand.id, 'of-model', model.id]}
        loadPage={(after_id) =>
          listCards(
            client,
            brand.id,
            {
              search: '',
              sort: 'newest',
              chosen: noFilters,
              after_id,
              page_size: pageSize,
            },
            { only_product_model_id: model.id },
          )
        }
      >
        {(card) => <SewingCardRow card={card} />}
      </RecordRows>
    </div>
  )
}
