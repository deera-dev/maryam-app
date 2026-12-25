import { type Choice, plainText } from '@/shared/entry-table/directory'
import { messages } from '@/shared/messages'

type ListedModel = {
  id: string
  code: string
  period_label: string | null
  fabric_name: string
}

export type ModelChoice = Choice & { code: string }

export function modelChoice(model: ListedModel): ModelChoice {
  const { id, code, period_label, fabric_name } = model
  return {
    id,
    code,
    label: period_label ? `${code} (${period_label})` : code,
    detail: fabric_name,
    names: [code, code.replace(/[^\p{L}\p{N}]/gu, '')],
  }
}

export function isInTwoYears(models: ModelChoice[], typed: string) {
  const code = plainText(typed)
  return models.filter((model) => plainText(model.code) === code).length > 1
}

export function describeUnknownCode(models: ModelChoice[], typed: string) {
  return isInTwoYears(models, typed)
    ? messages.productModel.twoYears
    : messages.entryTable.unknown
}
