import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { StaffListRow } from './staff-requests'
import { describeRoles, StaffStatus, staffName } from './staff-status'

const texts = messages.staff

export const staffTable: ListTable<
  StaffListRow,
  Database['public']['Enums']['staff_sort']
> = {
  label: messages.staff.title,
  sort: 'name',
  name: staffName,
  badge: ({ status }) => (status === 'active' ? null : <StaffStatus status={status} />),
  page: ({ id }) => ({ to: '/staff/$staffId', params: { staffId: id } }),
  columns: [
    {
      id: 'roles',
      label: texts.roles,
      text: (staff) => (staff.status === 'pending' ? null : describeRoles(staff)),
      hasOwnLine: true,
    },
    {
      id: 'username',
      label: texts.username,
      text: ({ full_name, username }) => (full_name ? username : null),
    },
    {
      id: 'signed-up',
      label: texts.signedUpOn,
      sort: 'newest',
      text: ({ created_at }) => formatDay(created_at),
      isNamed: true,
    },
  ],
}
