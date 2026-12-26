import {
  holdsRole,
  type StaffBrand,
  type StaffRole,
  seesSalaries,
} from '@/shared/current-staff'

export type PageRoles = StaffRole[] | 'owner' | 'salary'

export function isOpenTo(brand: StaffBrand, roles: PageRoles) {
  if (roles === 'owner') return brand.is_owner
  return roles === 'salary' ? seesSalaries(brand) : holdsRole(brand, roles)
}
