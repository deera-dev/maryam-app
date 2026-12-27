import { Link } from '@tanstack/react-router'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { TotalPanel } from '@/shared/ui/total-panel'
import { CopyCosts } from './copy-costs'
import { CostBreakdown } from './cost-breakdown'
import type { CostStatus, ProductCosts } from './cost-requests'
import { nameGaps } from './cost-table'

const texts = messages.productModelCost

export function CostStatusBadge({ status }: { status: CostStatus }) {
  return (
    <StatusBadge
      status={status === 'final' ? 'done' : 'pending'}
      label={texts.statuses[status]}
    />
  )
}

type ModelCostProps = { modelId: string; cost: ProductCosts }

export function ModelCost({ modelId, cost }: ModelCostProps) {
  const { brand } = useCurrentStaff()
  const { status, pieces, passed, typed, gaps, unpriced, cost_so_far } = cost
  const isFinal = status === 'final'
  const isKnown = typeof typed?.known_cost === 'number'

  return (
    <div className="flex max-w-xl flex-col items-start gap-5">
      <TotalPanel
        label={gaps.length > 0 ? texts.soFar : texts.production}
        total={cost_so_far === null ? texts.incomplete : formatRupiah(cost_so_far)}
      />
      {managesBrand(brand) ? (
        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild>
            <Link to="/products/$modelId/costs" params={{ modelId }}>
              {messages.costForm.title}
            </Link>
          </Button>
          <CopyCosts modelId={modelId} cost={cost} />
        </div>
      ) : null}
      <div className="flex flex-col items-start gap-2">
        <CostStatusBadge status={status} />
        {isKnown || pieces === 0 ? null : (
          <p>
            {isFinal
              ? texts.dividedByPassed.replace('{amount}', formatPieces(passed))
              : texts.dividedByCut.replace('{amount}', formatPieces(pieces))}
          </p>
        )}
        {unpriced > 0 && !isKnown ? (
          <p className="font-semibold">
            {texts.incompleteHint.replace('{amount}', String(unpriced))}
          </p>
        ) : null}
        {gaps.length > 0 ? (
          <p className="font-semibold">
            {texts.notRecordedYet.replace('{names}', nameGaps(gaps))}
          </p>
        ) : null}
      </div>
      <CostBreakdown modelId={modelId} cost={cost} />
      <RejectedPieces cost={cost} />
    </div>
  )
}

function RejectedPieces({ cost }: { cost: ProductCosts }) {
  const { rejected, reject_loss, reject_reasons } = cost
  if (rejected === 0) return null
  return (
    <section className="flex w-full flex-col gap-2">
      <h2 className="title text-2xl">{texts.rejected}</h2>
      <p>
        {texts.rejectedPieces.replace('{amount}', formatPieces(rejected))}
        {reject_loss === null
          ? null
          : ` · ${texts.rejectLossEach.replace('{amount}', formatRupiah(reject_loss))}`}
      </p>
      <ul aria-label={texts.rejected} className="panel px-4 py-2">
        {reject_reasons.map(({ id, name, quantity }) => (
          <li key={id} className="flex justify-between gap-4 py-1">
            <span className="min-w-0 break-words">{name}</span>
            <span className="shrink-0 font-bold">{formatPieces(quantity)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
