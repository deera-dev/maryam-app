import { z } from 'zod'
import { readKept } from '@/shared/entry-table/kept-json'
import { messages } from '@/shared/messages'

const newFabricRules = z.object({
  id: z.string(),
  name: z.string(),
  vendor_code: z.string(),
  fabric_type_id: z.string(),
  short_code: z.string(),
  unit: z.enum(['yard', 'panel']),
})
const newFabricsRules = z.record(z.string(), newFabricRules)
const newColorsRules = z.array(z.string())

export type NewFabric = z.infer<typeof newFabricRules>
export type NewFabrics = Record<string, NewFabric>
export type FabricProblems = Partial<Record<keyof NewFabric, string>>

export const readNewFabrics = (content: string) =>
  readKept<NewFabrics>(newFabricsRules, content, {})

export const readNewColors = (content: string) =>
  readKept<string[]>(newColorsRules, content, [])

export function addNewFabrics(known: NewFabrics, names: Record<string, string>) {
  const type = Object.values(known).at(-1)?.fabric_type_id ?? ''
  const added = Object.entries(names).map(([key, name]): [string, NewFabric] => [
    key,
    {
      id: crypto.randomUUID(),
      name,
      vendor_code: '',
      fabric_type_id: type,
      short_code: '',
      unit: 'yard',
    },
  ])
  return { ...known, ...Object.fromEntries(added) }
}

export function changeNewFabric(
  known: NewFabrics,
  key: string,
  changes: Partial<NewFabric>,
): NewFabrics {
  const type = changes.fabric_type_id
  return Object.fromEntries(
    Object.entries(known).map(([name, fabric]) => {
      if (name === key) return [name, { ...fabric, ...changes }]
      const isUntyped = type && fabric.fabric_type_id === ''
      return [name, isUntyped ? { ...fabric, fabric_type_id: type } : fabric]
    }),
  )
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
