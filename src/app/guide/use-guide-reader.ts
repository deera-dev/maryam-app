import { useSearch } from '@tanstack/react-router'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import type { GuideRole } from './daily-topics'
import type { GuideSearch } from './guide-search'
import { brandAs } from './guides'

export function nameOfRole(role: GuideRole) {
  return role === 'owner' ? messages.staff.owner : messages.role[role]
}

export function useGuideReader() {
  const { brand } = useCurrentStaff()
  const { role }: GuideSearch = useSearch({ strict: false })
  const choosesRole = managesBrand(brand)
  const chosen = choosesRole ? role : undefined
  const ownRoles: GuideRole[] = brand.is_owner ? ['owner'] : brand.roles
  return {
    brand: chosen ? brandAs(brand, chosen) : brand,
    choosesRole,
    role: chosen,
    ownRole: ownRoles[0],
    title: (chosen ? [chosen] : ownRoles).map(nameOfRole).join(', '),
  }
}
