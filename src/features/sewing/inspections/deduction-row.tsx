import { Link } from '@tanstack/react-router'
import { formatDay, formatRupiah } from '@/shared/format'
import { Button } from '@/shared/ui/button'
import { describeMaker } from '../maker-field'
import { DecisionBadge, DeductionActions } from './deduction-actions'
import type { Deduction } from './inspection-requests'

export function DeductionRow({ deduction }: { deduction: Deduction }) {
  return (
    <div className="flex flex-col items-start gap-2 py-4">
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-lg">
          {describeMaker(deduction.worker_code, deduction.worker_name)}
        </span>
        <DecisionBadge decision={deduction.decision} />
      </div>
      <span className="title text-2xl">{formatRupiah(deduction.amount)}</span>
      <span className="break-words text-muted-foreground">
        {[
          `${deduction.quantity} pcs`,
          deduction.reasons,
          `${deduction.model_code} ${deduction.size_name}`,
          formatDay(deduction.inspected_on),
        ].join(' · ')}
      </span>
      <Button asChild variant="link" size="inline">
        <Link to="/sewing-cards/$cardId" params={{ cardId: deduction.sewing_card_id }}>
          {deduction.card_number}
        </Link>
      </Button>
      <DeductionActions deduction={deduction} />
    </div>
  )
}
