import type { StaffRole } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { FabricUnit } from './fabric-requests'

export const fabricEditors: StaffRole[] = ['fabric_warehouse']
export const fabricReaders: StaffRole[] = ['fabric_warehouse', 'cutting', 'finance']

export function fabricName(fabric: { name: string; vendor_code: string | null }) {
  return [fabric.vendor_code, fabric.name].filter(Boolean).join(' ')
}

export function formatQuantity(quantity: number, unit: FabricUnit) {
  return `${formatNumber(quantity)} ${messages.fabric.units[unit].toLowerCase()}`
}
