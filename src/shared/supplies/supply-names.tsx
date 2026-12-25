import type { Database } from '@/lib/database.types'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'

type Enums = Database['public']['Enums']
export type SupplyUnit = Enums['supply_unit']
export type SupplyLevel = Enums['supply_level']

const texts = messages.supply

export function formatSupply(quantity: number, unit: SupplyUnit) {
  return `${formatNumber(quantity)} ${texts.units[unit].toLowerCase()}`
}

export function LevelBadge({ level }: { level: SupplyLevel }) {
  if (level === 'enough') return null
  return (
    <StatusBadge
      status={level === 'low' ? 'pending' : 'voided'}
      label={texts.levels[level]}
    />
  )
}
