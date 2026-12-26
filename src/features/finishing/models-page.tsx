import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { finishingReaders, finishingStaff } from './finishing-roles'
import { type FinishingStage, listFinishingModels } from './model-requests'
import { describeModel, modelTable, nameOfModel } from './model-table'
import { StageBadge } from './stage-badge'

const texts = messages.finishing
const filters = [
  { id: 'statuses' as const, label: texts.stage, options: toOptions(texts.stages) },
  { id: 'dates' as const, label: texts.arrivedOn, options: [], isDates: true },
]

export function ModelsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title} roles={finishingReaders}>
      <ListScreen
        key={brand.id}
        screen="finishing-models"
        icon="iron"
        title={texts.title}
        searchLabel={messages.productModel.search}
        sorts={texts.sorts}
        filters={filters}
        queryKey={['finishing', 'models', brand.id]}
        loadPage={({ chosen, ...page }) =>
          listFinishingModels(client, brand.id, {
            ...page,
            stages: chosen.statuses as FinishingStage[],
            dates: chosen.dates,
          })
        }
        empty={texts.empty}
        table={modelTable}
        action={
          holdsRole(brand, finishingStaff) ? (
            <Button asChild className="sm:self-start">
              <Link to="/finishing/work/new">
                <Plus aria-hidden className="size-5" />
                {messages.finishingWork.add}
              </Link>
            </Button>
          ) : null
        }
      >
        {(model) => (
          <Link
            to="/finishing/$modelId"
            params={{ modelId: model.id }}
            className={rowClasses}
          >
            <RecordRow
              name={nameOfModel(model)}
              detail={describeModel(model)}
              badge={
                model.stage === 'at_finishing' ? null : <StageBadge stage={model.stage} />
              }
            />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
