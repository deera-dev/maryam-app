import { z } from 'zod'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import type { PrinterUse } from './paper'

const storageKey = 'maryam-printers'
export const printerUses = [
  'sewing_card',
  'work_order_card',
  'production_receipt',
  'report',
  'label',
] as const satisfies readonly PrinterUse[]
const everyUse = [...printerUses, 'receipt'] as const satisfies readonly PrinterUse[]

const printersSchema = z.partialRecord(z.enum(everyUse), z.string().min(1))

export type Printers = z.infer<typeof printersSchema>

export function readPrinters(): Printers {
  try {
    return printersSchema.parse(JSON.parse(readFromDevice(storageKey) ?? ''))
  } catch {
    return {}
  }
}

export function keepPrinter(use: PrinterUse, printer: string): Printers {
  const { [use]: _, ...others } = readPrinters()
  const printers = printer ? { ...others, [use]: printer } : others
  keepOnDevice(storageKey, JSON.stringify(printers))
  return printers
}

export const directPrinter = (use: PrinterUse | undefined) =>
  use ? readPrinters()[use] : undefined

export const isComputer = () => !/Android|iPhone|iPad/.test(navigator.userAgent)
