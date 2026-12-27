import { createContext, useContext } from 'react'
import type { Database } from '@/lib/database.types'

export type StaffRole = Database['public']['Enums']['staff_role']
type BrandRow = Database['public']['Functions']['my_brands']['Returns'][number]

export type StaffBrand = Omit<BrandRow, 'primary_color' | 'session_timeout_minutes'> & {
  primary_color: string | null
  session_timeout_minutes: number | null
}

export type CurrentStaff = {
  id: string
  username: string
  brand: StaffBrand
}

const StaffContext = createContext<CurrentStaff | null>(null)

export const CurrentStaffProvider = StaffContext.Provider

export function useCurrentStaff() {
  const staff = useContext(StaffContext)
  if (!staff) throw new Error('useCurrentStaff needs a signed-in staff member')
  return staff
}

export function managesBrand({ is_owner, roles }: StaffBrand) {
  return is_owner || roles.includes('admin')
}

export function holdsRole(brand: StaffBrand, roles: StaffRole[]) {
  return managesBrand(brand) || roles.some((role) => brand.roles.includes(role))
}

export function seesSalaries({ is_owner, roles, permissions }: StaffBrand) {
  return (
    is_owner ||
    (permissions.includes('view_salary') &&
      roles.some((role) => role === 'admin' || role === 'finance'))
  )
}

export function handlesSalaryOf({ id, brand }: CurrentStaff, staffId: string) {
  return brand.is_owner || id !== staffId
}

export type PageRoles =
  StaffRole[] | 'owner' | 'money' | 'salary' | 'cost' | 'set_cost' | 'profit'

export function isOpenTo(brand: StaffBrand, roles: PageRoles) {
  if (roles === 'owner') return brand.is_owner
  if (roles === 'salary') return seesSalaries(brand)
  if (roles === 'cost') return seesCosts(brand)
  if (roles === 'set_cost') return seesCosts(brand) && managesBrand(brand)
  if (roles === 'profit') return seesCosts(brand) && holdsRole(brand, ['finance'])
  return roles === 'money' ? seesMoney(brand) : holdsRole(brand, roles)
}

export function seesCosts({ is_owner, permissions }: StaffBrand) {
  return is_owner || permissions.includes('view_cost')
}

export function seesMoney({ is_owner, roles }: StaffBrand) {
  return is_owner || roles.includes('finance')
}

export function voidsAll({ is_owner, permissions }: StaffBrand) {
  return is_owner || permissions.includes('void_transaction')
}
