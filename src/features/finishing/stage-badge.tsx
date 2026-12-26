import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { FinishingStage } from './model-requests'

const looks = {
  at_finishing: 'inProgress',
  on_its_way: 'pending',
  finished: 'done',
} as const

export function StageBadge({ stage }: { stage: FinishingStage }) {
  return <StatusBadge status={looks[stage]} label={messages.finishing.stages[stage]} />
}
