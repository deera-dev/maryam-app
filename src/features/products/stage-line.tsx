import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatMoment } from '@/shared/format'
import { Icon } from '@/shared/icons/icon'
import { messages } from '@/shared/messages'
import { nameOfStep, ownSteps } from '@/shared/production/next-steps'
import type { JourneyStage } from '@/shared/production/stage-requests'
import { iconOfStage } from '@/shared/production/stages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'

const texts = messages.production

type StageLineProps = {
  modelId: string
  reached: JourneyStage
  isPassed: boolean
}

function describeMove({ moved_at, moved_by }: JourneyStage, isPassed: boolean) {
  if (!moved_at) return isPassed ? texts.notRecorded : texts.notReached
  const time = formatMoment(moved_at)
  return moved_by ? texts.by.replace('{name}', moved_by).replace('{time}', time) : time
}

export function StageLine({ modelId, reached, isPassed }: StageLineProps) {
  const { brand } = useCurrentStaff()
  const { stage, pieces, moved_at } = reached
  const steps = pieces > 0 ? ownSteps(brand, stage) : []
  const waitsFor = pieces > 0 && steps.length === 0 ? nameOfStep(stage) : null

  return (
    <li className="flex flex-col gap-3 border-b py-3.5 last:border-b-0">
      <span className={cn('flex items-center gap-3.5', pieces === 0 && 'opacity-70')}>
        <span className="satin flex size-12 shrink-0 items-center justify-center rounded-[1.1rem] bg-tile tile-lift">
          <Icon name={iconOfStage(stage)} filled className="size-7 text-satin-icon" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="break-words font-bold text-lg leading-tight">
            {texts.stages[stage]}
          </span>
          <span className="break-words text-muted-foreground">
            {describeMove(reached, isPassed)}
          </span>
          {waitsFor ? (
            <span className="break-words text-muted-foreground">
              {texts.nextStep.replace('{step}', waitsFor)}
            </span>
          ) : null}
        </span>
        {pieces > 0 ? (
          <span className="title shrink-0 text-2xl">{formatPieces(pieces)}</span>
        ) : null}
        {pieces === 0 && moved_at ? (
          <>
            <span className="sr-only">{texts.done}</span>
            <Check aria-hidden className="size-6 shrink-0 text-primary" />
          </>
        ) : null}
      </span>
      {steps.length > 0 ? (
        <span className="flex flex-wrap gap-2 sm:pl-15.5">
          {steps.map(({ name, link }) => (
            <Button
              key={name}
              asChild
              variant="outline"
              size="sm"
              className="max-sm:w-full"
            >
              <Link {...link([modelId])}>{name}</Link>
            </Button>
          ))}
        </span>
      ) : null}
    </li>
  )
}
