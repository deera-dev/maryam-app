import { z } from 'zod'
import { readKept } from '@/shared/entry-table/kept-json'
import type { NewRecords } from '@/shared/entry-table/new-records'

const newSupplierRules = z.object({ id: z.string(), name: z.string() })
const newSuppliersRules = z.record(z.string(), newSupplierRules)

export type NewSuppliers = NewRecords<z.infer<typeof newSupplierRules>>

export const readNewSuppliers = (content: string) =>
  readKept<NewSuppliers>(newSuppliersRules, content, {})

export const createNewSupplier = (name: string): NewSuppliers[string] => ({
  id: crypto.randomUUID(),
  name: name.slice(0, 100),
})
