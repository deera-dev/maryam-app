import { Link } from '@tanstack/react-router'
import { useCurrentStaff } from '@/shared/current-staff'
import { ownSteps } from '@/shared/production/next-steps'
import type { JourneyStage } from '@/shared/production/stage-requests'
import { describeStage } from '@/shared/production/stages'
import { Button } from '@/shared/ui/button'

type FirstStepProps = { modelId: string; journey: JourneyStage[] }

export function FirstStep({ modelId, journey }: FirstStepProps) {
  const { brand } = useCurrentStaff()
  for (const { stage, pieces } of journey) {
    const [step] = pieces > 0 ? ownSteps(brand, stage) : []
    if (!step) continue
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
        <span className="font-bold text-lg">{describeStage(stage, pieces)}</span>
        <Button asChild variant="onSatin">
          <Link {...step.link([modelId])}>{step.name}</Link>
        </Button>
      </div>
    )
  }
  return null
}
