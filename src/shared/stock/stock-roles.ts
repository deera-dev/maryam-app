import type { StaffRole } from '@/shared/current-staff'

export const stockReaders: StaffRole[] = [
  'distribution',
  'cashier',
  'finishing',
  'finance',
]
export const stockKeepers: StaffRole[] = ['distribution']
export const locationKeepers: StaffRole[] = ['distribution', 'cashier']
export const orderReaders: StaffRole[] = ['distribution', 'finance']
