import { z } from 'zod'
import { readKept } from '@/shared/entry-table/kept-json'
import type { NewRecords } from '@/shared/entry-table/new-records'
import { messages } from '@/shared/messages'
import { supplyUnits } from './supply-rules'

const newSupplyRules = z.object({
  id: z.string(),
  name: z.string(),
  supply_type_id: z.string(),
  unit: z.union([z.enum(supplyUnits), z.literal('')]),
})
const newSuppliesRules = z.record(z.string(), newSupplyRules)

export type NewSupply = z.infer<typeof newSupplyRules>
export type NewSupplies = NewRecords<NewSupply>
export type SupplyProblems = Partial<Record<keyof NewSupply, string>>

export const readNewSupplies = (content: string) =>
  readKept<NewSupplies>(newSuppliesRules, content, {})

export function createNewSupply(name: string, latest: NewSupply | undefined): NewSupply {
  return {
    id: crypto.randomUUID(),
    name,
    supply_type_id: latest?.supply_type_id ?? '',
    unit: '',
  }
}

export function checkNewSupply(supply: NewSupply): SupplyProblems {
  const name = supply.name.trim()
  return {
    ...(name === '' ? { name: messages.check.required } : {}),
    ...(name.length > 100 ? { name: messages.check.tooLong } : {}),
    ...(supply.supply_type_id === '' ? { supply_type_id: messages.check.choose } : {}),
    ...(supply.unit === '' ? { unit: messages.check.choose } : {}),
  }
}

export const supplyDuplicates = (alreadySaved: string) => [
  {
    field: 'new_supplies' as const,
    message: messages.supply.duplicate,
    constraint: 'supplies_name_key',
  },
  { field: 'rows' as const, message: alreadySaved },
]
