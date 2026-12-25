import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { StaffListRow } from './staff-requests'

const badges = { pending: 'pending', active: 'done', closed: 'draft' } as const

export function StaffStatus({ status }: Pick<StaffListRow, 'status'>) {
  return <StatusBadge status={badges[status]} label={messages.staff.status[status]} />
}

export function toOptions(names: Record<string, string>) {
  return Object.entries(names).map(([value, label]) => ({ value, label }))
}

export function staffName({
  full_name,
  username,
}: Pick<StaffListRow, 'full_name' | 'username'>) {
  return full_name ?? username
}

export function describeRoles({
  is_owner,
  is_developer,
  roles,
}: Pick<StaffListRow, 'is_owner' | 'is_developer' | 'roles'>) {
  const names = [
    ...(is_developer ? [messages.staff.developer] : []),
    ...(is_owner && !is_developer ? [messages.staff.owner] : []),
    ...roles.map((role) => messages.role[role]),
  ]
  return names.join(', ') || messages.staff.noRole
}
