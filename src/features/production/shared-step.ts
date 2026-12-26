import type { StaffBrand } from '@/shared/current-staff'
import { nameOfStep, ownSteps } from '@/shared/production/next-steps'
import type { ProductionModel } from '@/shared/production/stage-requests'
import { type ProductionStage, stages } from '@/shared/production/stages'

export function sharedStep(
  brand: StaffBrand,
  models: ProductionModel[],
  chosen: ProductionStage[],
) {
  for (const stage of chosen.length > 0 ? chosen : stages) {
    const [step] = ownSteps(brand, stage)
    if (step && models.every((model) => model[stage] > 0)) return { stage, step }
  }
  return null
}

export function nextStepOf(
  brand: StaffBrand,
  model: ProductionModel,
  chosen: ProductionStage[],
) {
  const own = sharedStep(brand, [model], chosen)
  if (own) return own.step.name
  const wanted = chosen.length > 0 ? chosen : stages
  const names = wanted.filter((stage) => model[stage] > 0).map(nameOfStep)
  return names.find(Boolean) ?? null
}
