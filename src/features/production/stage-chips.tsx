import { cn } from '@/shared/cn'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { type ProductionStage, stages } from '@/shared/production/stages'
import { useStageCounts } from './use-stage-counts'

const texts = messages.production
const chipClasses =
  'press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-wash px-3.5 font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-pressed:bg-picked aria-pressed:text-on-satin'

type StageChipsProps = {
  chosen: ProductionStage[]
  onChange: (stages: ProductionStage[]) => void
}

export function StageChips({ chosen, onChange }: StageChipsProps) {
  const counts = useStageCounts()
  const countOf = (stage: ProductionStage) =>
    counts.data?.find((counted) => counted.stage === stage)?.models ?? 0
  const shown = stages.filter((stage) => chosen.includes(stage) || countOf(stage) > 0)

  return (
    <fieldset className="flex min-w-0 flex-wrap gap-1.5">
      <legend className="sr-only">{texts.stage}</legend>
      <button
        type="button"
        aria-pressed={chosen.length === 0}
        className={chipClasses}
        onClick={() => onChange([])}
      >
        {texts.everything}
      </button>
      {shown.map((stage) => (
        <button
          key={stage}
          type="button"
          aria-pressed={chosen.includes(stage)}
          className={chipClasses}
          onClick={() => onChange([stage])}
        >
          {texts.stages[stage]}
          <span className={cn('font-bold', !counts.data && 'invisible')}>
            {formatNumber(countOf(stage))}
          </span>
        </button>
      ))}
    </fieldset>
  )
}
