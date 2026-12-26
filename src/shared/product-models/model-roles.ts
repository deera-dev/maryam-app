import type { StaffRole } from '@/shared/current-staff'

export const cuttingRecorders: StaffRole[] = ['cutting', 'fabric_warehouse']
export const cutReaders: StaffRole[] = [...cuttingRecorders, 'finance']
export const workOrderReaders: StaffRole[] = [...cuttingRecorders, 'sewing']
