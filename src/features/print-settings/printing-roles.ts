import type { StaffRole } from '@/shared/current-staff'

export const receiptStaff: StaffRole[] = ['cashier']
export const directPrintingStaff: StaffRole[] = [
  'sewing',
  'finance',
  'cutting',
  'fabric_warehouse',
]
export const shiftingStaff: StaffRole[] = ['sewing']
export const printingStaff: StaffRole[] = [...directPrintingStaff, ...receiptStaff]
export const labelStaff: StaffRole[] = ['sewing', 'cutting', 'fabric_warehouse']
