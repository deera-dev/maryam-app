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

const printersSchema = z.partialRecord(z.enum(printerUses), z.string().min(1))

export type Printers = z.infer<typeof printersSchema>

export function readPrinters(): Printers {
  try {
    return printersSchema.parse(JSON.parse(readFromDevice(storageKey) ?? ''))
  } catch {
    return {}
  }
}

export function keepPrinters(printers: Printers) {
  keepOnDevice(storageKey, JSON.stringify(printers))
}

export const directPrinter = (use: PrinterUse | undefined) =>
  use ? readPrinters()[use] : undefined
