import { z } from 'zod'
import { readKept } from '@/shared/entry-table/kept-json'
import type { NewRecords } from '@/shared/entry-table/new-records'
import { messages } from '@/shared/messages'

const newFabricRules = z.object({
  id: z.string(),
  name: z.string(),
  vendor_code: z.string(),
  fabric_type_id: z.string(),
  short_code: z.string(),
  unit: z.enum(['yard', 'panel']),
  supplier_id: z.string().default(''),
})
const newFabricsRules = z.record(z.string(), newFabricRules)
const newColorsRules = z.array(z.string())

export type NewFabric = z.infer<typeof newFabricRules>
export type NewFabrics = NewRecords<NewFabric>
export type FabricProblems = Partial<Record<keyof NewFabric, string>>

export const readNewFabrics = (content: string) =>
  readKept<NewFabrics>(newFabricsRules, content, {})

export const readNewColors = (content: string) =>
  readKept<string[]>(newColorsRules, content, [])

export function createNewFabric(name: string, latest: NewFabric | undefined): NewFabric {
  return {
    id: crypto.randomUUID(),
    name,
    vendor_code: '',
    fabric_type_id: latest?.fabric_type_id ?? '',
    short_code: '',
    unit: 'yard',
    supplier_id: latest?.supplier_id ?? '',
  }
}

export function checkNewFabric(fabric: NewFabric, takenCodes: string[]): FabricProblems {
  const isTaken = takenCodes.filter((code) => code === fabric.short_code).length > 1
  return {
    ...(fabric.name.trim() === '' ? { name: messages.check.required } : {}),
    ...(fabric.fabric_type_id === '' ? { fabric_type_id: messages.check.choose } : {}),
    ...(isTaken ? { short_code: messages.fabric.duplicateShortCode } : {}),
    ...(/^[A-Z]{3}$/.test(fabric.short_code)
      ? {}
      : { short_code: messages.fabric.checkShortCode }),
  }
}
