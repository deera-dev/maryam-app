import type { StaffRole } from '@/shared/current-staff'

export const finishingStaff: StaffRole[] = ['finishing']
export const finishingReaders: StaffRole[] = [...finishingStaff, 'sewing', 'finance']
export const batchReceivers: StaffRole[] = ['distribution', 'cashier']
export const batchListers: StaffRole[] = [...finishingStaff, 'distribution', 'finance']
export const batchReaders: StaffRole[] = [...finishingStaff, ...batchReceivers, 'finance']
