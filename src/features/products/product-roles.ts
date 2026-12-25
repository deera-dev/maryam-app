import type { StaffRole } from '@/shared/current-staff'
import { cutReaders } from '@/shared/product-models/model-roles'
import { stockReaders } from '@/shared/stock/stock-roles'

export const productReaders: StaffRole[] = [...new Set([...stockReaders, ...cutReaders])]
