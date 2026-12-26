import type { Database } from '@/lib/database.types'
import type { StaffBrand } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { ProductionModel } from '@/shared/production/stage-requests'
import { type ProductionStage, stages } from '@/shared/production/stages'
import { nextStepOf } from './shared-step'

const texts = messages.production

export type ModelTable = ListTable<
  ProductionModel,
  Database['public']['Enums']['quantity_sort']
>

export function nameOfModel({ code, period_label }: ProductionModel) {
  return joinFacts([code, period_label])
}

export function modelTable(
  brand: StaffBrand,
  chosen: ProductionStage[],
  lead: ModelTable['lead'],
): ModelTable {
  return {
    label: messages.cutting.code,
    sort: 'code',
    name: nameOfModel,
    page: ({ id }) => ({ to: '/products/$modelId', params: { modelId: id } }),
    lead,
    columns: [
      {
        id: 'cut-on',
        label: messages.cutting.date,
        sort: 'newest',
        text: ({ cut_on }) => formatDay(cut_on),
      },
      ...stages.map((stage) => ({
        id: stage,
        label: texts.stages[stage],
        amount: (model: ProductionModel) => model[stage] || null,
      })),
      {
        id: 'next',
        label: texts.next,
        isNamed: true,
        text: (model) => nextStepOf(brand, model, chosen),
      },
    ],
  }
}
