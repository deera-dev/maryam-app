import { Link } from '@tanstack/react-router'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import type { ProductionModel } from '@/shared/production/stage-requests'
import { describeStages, type ProductionStage } from '@/shared/production/stages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { nameOfModel } from './model-table'
import { nextStepOf } from './shared-step'
import { type Tick, TickBox } from './tick-box'

const texts = messages.production

type ModelRowProps = {
  model: ProductionModel
  chosen: ProductionStage[]
  tick: Tick
  hasTicks: boolean
}

export function ModelRow({ model, chosen, tick, hasTicks }: ModelRowProps) {
  const { brand } = useCurrentStaff()
  const where = describeStages(model)
  const next = nextStepOf(brand, model, chosen)
  const note = next ? texts.nextStep.replace('{step}', next) : where && texts.forSale

  return (
    <div className="-ml-3 flex items-center">
      {hasTicks ? <TickBox code={model.code} tick={tick} /> : null}
      <Link
        to="/products/$modelId"
        params={{ modelId: model.id }}
        className={cn(rowClasses, 'ml-0 min-w-0 flex-1 pl-1', !hasTicks && 'pl-3')}
      >
        <RecordRow
          name={nameOfModel(model)}
          detail={where || texts.finished}
          note={note || undefined}
        />
      </Link>
    </div>
  )
}
