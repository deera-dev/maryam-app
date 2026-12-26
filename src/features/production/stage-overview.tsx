import { Link } from '@tanstack/react-router'
import { cn } from '@/shared/cn'
import { formatNumber } from '@/shared/format'
import { Icon } from '@/shared/icons/icon'
import { messages } from '@/shared/messages'
import { iconOfStage, isStageShown, stages } from '@/shared/production/stages'
import { useStageCounts } from './use-stage-counts'

const texts = messages.production

export function StageOverview() {
  const counts = useStageCounts()
  if (!counts.isEnabled || (counts.isError && !counts.data)) return null
  const shown = stages
    .map(
      (stage) =>
        counts.data?.find((counted) => counted.stage === stage) ?? {
          stage,
          pieces: 0,
          models: 0,
        },
    )
    .filter(({ stage, pieces }) => isStageShown(stage, pieces))

  return (
    <section aria-labelledby="stages" className="flex flex-col gap-3 pt-4">
      <h2 id="stages" className="title text-2xl">
        {texts.now}
      </h2>
      <ul className="panel grid grid-cols-3 gap-1 p-2 lg:grid-cols-6">
        {shown.map(({ stage, pieces, models }) => (
          <li key={stage} className="flex min-w-0">
            <Link
              to="/production"
              search={{ status: stage }}
              className="press flex w-full min-w-0 flex-col items-center gap-0.5 rounded-control px-1 py-3 text-center outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50"
            >
              <span className="satin mb-1 flex size-12 items-center justify-center rounded-[1.1rem] bg-tile tile-lift">
                <Icon
                  name={iconOfStage(stage)}
                  filled
                  className="size-7 text-satin-icon"
                />
              </span>
              <span className={cn('title text-xl', !counts.data && 'opacity-40')}>
                {formatNumber(pieces)}
              </span>{' '}
              <span className="max-w-full break-words font-semibold leading-tight">
                {texts.stages[stage]}
              </span>{' '}
              <span className="text-muted-foreground">
                {texts.picked.replace('{amount}', formatNumber(models))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
