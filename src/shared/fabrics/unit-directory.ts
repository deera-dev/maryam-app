import { createDirectory } from '@/shared/entry-table/directory'
import { messages } from '@/shared/messages'
import { type LengthUnit, lengthUnits } from './fabric-length'

const otherNames: Record<LengthUnit, string[]> = {
  yard: ['Yards', 'Yd'],
  meter: ['Meter', 'Mtr'],
  centimeter: ['Centimeter', 'Sentimeter', 'Senti'],
  panel: [],
}

export const unitDirectory = createDirectory(
  lengthUnits.map((id) => ({
    id,
    label: messages.fabricLength.short[id],
    names: otherNames[id],
  })),
)
