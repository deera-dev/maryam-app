import { z } from 'zod'
import type { Database } from '@/lib/database.types'

type Enums = Database['public']['Enums']
export type CostPart = Exclude<Enums['cost_part'], 'lining' | 'embroidery'>

const costParts = [
  'fabric',
  'supply',
  'cutting',
  'sewing',
  'finishing',
  'other',
] as const satisfies CostPart[]
const supplyUnits = [
  'roll',
  'piece',
  'pack',
  'dozen',
  'box',
  'kilogram',
  'meter',
] as const satisfies Enums['supply_unit'][]

const doneTasks = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    quantity: z.number(),
    amount: z.number(),
  }),
)
const reasons = z.array(
  z.object({ id: z.string(), name: z.string(), quantity: z.number() }),
)
const typedCosts = z
  .object({
    note: z.string().nullable(),
    known_cost: z.number().nullable(),
    counts_known: z.boolean(),
    without_supplies: z.boolean(),
    without_finishing: z.boolean(),
  })
  .nullable()
const costItems = z.array(
  z.object({
    part: z.enum(costParts),
    name: z.string().nullable(),
    quantity: z.number(),
    unit: z.enum(['yard', 'meter', 'centimeter', 'panel']).nullable(),
    unit_price: z.number(),
    for_pieces: z.number(),
    counted_pieces: z.number(),
    total: z.number(),
    is_standard: z.boolean(),
    standard_quantity: z.number().nullable(),
    standard_price: z.number().nullable(),
  }),
)
const used = { name: z.string(), quantity: z.number(), total: z.number().nullable() }
const mainFabric = z.object({
  name: z.string(),
  unit: z.enum(['yard', 'panel']),
  price: z.number().nullable(),
})
const cutFabrics = z.array(
  z.object({
    ...used,
    color: z.string(),
    unit: z.enum(['yard', 'panel']),
    unit_price: z.number().nullable(),
    is_lining: z.boolean(),
  }),
)
const records = z.object({
  fabric: cutFabrics,
  supply: z.array(z.object({ ...used, unit: z.enum(supplyUnits) })),
  sewing: z.array(z.object({ rate: z.number(), quantity: z.number() })),
})

const fixedCosts = z.array(
  z.object({ id: z.string(), name: z.string(), amount: z.number() }),
)
export const storeCosts = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    added: z.number(),
    unit_cost: z.number().nullable(),
  }),
)

export const costJson = z.object({
  fixed_costs: fixedCosts,
  store_costs: storeCosts,
  finishing_tasks: doneTasks,
  reject_reasons: reasons,
  typed: typedCosts,
  items: costItems,
  main_fabric: mainFabric,
  records,
})
