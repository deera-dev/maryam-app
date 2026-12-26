import { Link } from '@tanstack/react-router'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { barClasses, stickyClasses } from '@/shared/drafts/save-bar'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { ProductionModel } from '@/shared/production/stage-requests'
import { describeStage, type ProductionStage } from '@/shared/production/stages'
import { Button } from '@/shared/ui/button'
import { sharedStep } from './shared-step'

const texts = messages.production

type PickBarProps = {
  picked: ProductionModel[]
  chosen: ProductionStage[]
  onClear: () => void
}

export function PickBar({ picked, chosen, onClear }: PickBarProps) {
  const { brand } = useCurrentStaff()
  if (picked.length === 0) return null
  const shared = sharedStep(brand, picked, chosen)
  const pieces = shared ? picked.reduce((sum, model) => sum + model[shared.stage], 0) : 0

  return (
    <div className={cn(stickyClasses, barClasses)}>
      <div role="status" className="flex min-w-0 flex-1 flex-col">
        <span className="title text-2xl">
          {texts.picked.replace('{amount}', formatNumber(picked.length))}
        </span>
        <span className="break-words font-medium leading-snug">
          {shared ? describeStage(shared.stage, pieces) : texts.noSharedStage}
        </span>
      </div>
      {shared ? (
        <Button
          asChild
          variant="onSatin"
          className="h-auto min-h-15 max-w-[58%] shrink py-2 text-center leading-tight"
        >
          <Link {...shared.step.link(picked.map(({ id }) => id))}>
            {shared.step.name}
          </Link>
        </Button>
      ) : (
        <Button variant="onSatin" onClick={onClear}>
          {texts.unpick}
        </Button>
      )}
    </div>
  )
}
