import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { Hint } from '@/shared/hints/hint'
import { ListFrame } from '@/shared/list/list-frame'
import { toOptions } from '@/shared/list/to-options'
import { useListChoices } from '@/shared/list/use-list-choices'
import { messages } from '@/shared/messages'
import { ownSteps } from '@/shared/production/next-steps'
import {
  listProductionModels,
  type ProductionModel,
} from '@/shared/production/stage-requests'
import {
  type ProductionStage,
  productionReaders,
  stages,
} from '@/shared/production/stages'
import { RoleOnly } from '@/shared/records/role-only'
import { ModelRow } from './model-row'
import { modelTable } from './model-table'
import { PickAll } from './pick-all'
import { PickBar } from './pick-bar'
import { sharedStep } from './shared-step'
import { StageChips } from './stage-chips'
import { TickBox } from './tick-box'

const texts = messages.production
const filters = [
  {
    id: 'statuses' as const,
    label: texts.stage,
    options: toOptions(texts.stages),
    isShownAbove: true,
  },
]
const sorts = Object.keys(texts.sorts) as (keyof typeof texts.sorts)[]

export function ProductionPage() {
  const { brand } = useCurrentStaff()
  return (
    <RoleOnly title={texts.title} roles={productionReaders}>
      <ProductionList key={brand.id} />
    </RoleOnly>
  )
}

function ProductionList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const choices = useListChoices({ screen: 'production', sorts, filters })
  const [picked, setPicked] = useState<ProductionModel[]>([])
  const chosen = choices.chosen.statuses as ProductionStage[]
  const hasTicks = stages.some((stage) => ownSteps(brand, stage).length > 0)

  const isPicked = ({ id }: ProductionModel) => picked.some((model) => model.id === id)
  const mayPick = (model: ProductionModel) => sharedStep(brand, [model], chosen) !== null
  const toggle = (model: ProductionModel) =>
    setPicked(
      isPicked(model) ? picked.filter(({ id }) => id !== model.id) : [...picked, model],
    )
  const tick = (model: ProductionModel) =>
    mayPick(model) ? { checked: isPicked(model), onChange: () => toggle(model) } : null

  return (
    <div className="flex flex-col">
      <ListFrame
        choices={choices}
        icon="scissors"
        title={texts.title}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={filters}
        queryKey={['production', 'models', brand.id]}
        loadPage={(page) => listProductionModels(client, brand.id, page)}
        empty={texts.empty}
        top={
          <>
            {hasTicks ? <Hint name="production" /> : null}
            <StageChips
              chosen={chosen}
              onChange={(next) => {
                setPicked([])
                choices.changeFilter('statuses', next)
              }}
            />
          </>
        }
        above={(rows) =>
          chosen.length === 1 ? (
            <PickAll models={rows.filter(mayPick)} picked={picked} onChange={setPicked} />
          ) : null
        }
        table={modelTable(
          brand,
          chosen,
          hasTicks
            ? (model) => <TickBox code={model.code} tick={tick(model)} />
            : undefined,
        )}
      >
        {(model) => (
          <ModelRow
            model={model}
            chosen={chosen}
            tick={tick(model)}
            hasTicks={hasTicks}
          />
        )}
      </ListFrame>
      <PickBar picked={picked} chosen={chosen} onClear={() => setPicked([])} />
    </div>
  )
}
