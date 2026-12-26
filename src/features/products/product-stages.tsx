import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import type { JourneyStage } from '@/shared/production/stage-requests'
import { isStageShown } from '@/shared/production/stages'
import { RetryMessage } from '@/shared/retry-message'
import { StageLine } from './stage-line'
import { useJourney } from './use-journey'

const texts = messages.production

export function ProductStages({ modelId }: { modelId: string }) {
  const journey = useJourney(modelId)

  if (!journey.data) {
    return journey.isError ? (
      <RetryMessage error={journey.error} onRetry={() => journey.refetch()} />
    ) : (
      <Loading />
    )
  }
  return <Journey modelId={modelId} journey={journey.data} />
}

type JourneyProps = { modelId: string; journey: JourneyStage[] }

function Journey({ modelId, journey }: JourneyProps) {
  const shown = journey.filter(({ stage, pieces }) => isStageShown(stage, pieces))
  const furthest = shown.findLastIndex(({ moved_at }) => moved_at !== null)

  return (
    <div className="flex max-w-xl flex-col gap-4">
      {shown.every(({ pieces }) => pieces === 0) ? <p>{texts.finished}.</p> : null}
      <ol aria-label={texts.stage} className="panel px-4">
        {shown.map((reached, index) => (
          <StageLine
            key={reached.stage}
            modelId={modelId}
            reached={reached}
            isPassed={index < furthest}
          />
        ))}
      </ol>
    </div>
  )
}
