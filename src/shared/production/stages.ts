import type { Database } from '@/lib/database.types'
import type { StaffRole } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import type { IconName } from '@/shared/icons/shapes'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'

export type ProductionStage = Database['public']['Enums']['production_stage']
export type StagePieces = Record<ProductionStage, number>

export const productionReaders: StaffRole[] = [
  'fabric_warehouse',
  'cutting',
  'sewing',
  'finishing',
  'distribution',
  'finance',
]

const stageShapes: Record<ProductionStage, { icon: IconName; isPassing?: boolean }> = {
  uncarded: { icon: 'scissors' },
  at_sewer: { icon: 'needle' },
  to_inspect: { icon: 'clipboard' },
  in_repair: { icon: 'sewingMachine', isPassing: true },
  at_finishing: { icon: 'iron' },
  on_its_way: { icon: 'crate', isPassing: true },
  in_warehouse: { icon: 'warehouse' },
  in_transit: { icon: 'box', isPassing: true },
  in_store: { icon: 'shop' },
}

export const stages = Object.keys(stageShapes) as ProductionStage[]

export const iconOfStage = (stage: ProductionStage) => stageShapes[stage].icon

export function isStageShown(stage: ProductionStage, pieces: number) {
  return pieces > 0 || !stageShapes[stage].isPassing
}

export function describeStages(pieces: StagePieces) {
  return joinFacts(
    stages
      .filter((stage) => pieces[stage] > 0)
      .map((stage) => describeStage(stage, pieces[stage])),
  )
}

export function describeStage(stage: ProductionStage, pieces: number) {
  const amount = messages.cutting.pieces.replace('{amount}', formatNumber(pieces))
  return `${amount} ${messages.production.stages[stage].toLowerCase()}`
}
