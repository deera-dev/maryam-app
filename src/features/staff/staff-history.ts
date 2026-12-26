import { formatDay } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const text = messages.staffHistory

function nameFrom(names: Record<string, string>) {
  return (value: unknown) => names[String(value)] ?? String(value)
}

export const staffHistoryTables: HistoryTables = {
  staff: {
    added: text.account,
    removed: text.accountRemoved,
    columns: {
      username: { label: messages.field.username },
      full_name: { label: text.fullName },
      phone: { label: text.phone },
      birth_date: { label: text.birthDate, show: (value) => formatDay(String(value)) },
      avatar_path: { label: text.photo, show: () => text.photo },
      status: {
        label: messages.staff.statusLabel,
        show: nameFrom(messages.staff.status),
      },
      password_reset_at: { label: text.passwordSet, labelOnly: true },
      must_change_password: { label: text.mustChangePassword },
    },
  },
  password_requests: {
    added: text.passwordRequested,
    removed: text.passwordRequest,
    columns: {
      status: {
        label: text.passwordRequest,
        show: nameFrom(messages.passwordRequest.status),
      },
    },
  },
  company_owners: { added: text.ownerGiven, removed: text.ownerTaken, columns: {} },
  company_developers: {
    added: text.developerGiven,
    removed: text.developerTaken,
    columns: {},
  },
  staff_brand_roles: {
    added: text.roleGiven,
    removed: text.roleTaken,
    columns: { role: { label: messages.staff.roles, show: nameFrom(messages.role) } },
  },
  staff_permissions: {
    added: text.permissionGiven,
    removed: text.permissionTaken,
    columns: {
      permission: {
        label: messages.staff.permissions,
        show: nameFrom(messages.permission),
      },
    },
  },
  staff_locations: {
    added: text.storeGiven,
    removed: text.storeTaken,
    columns: { location_id: { label: messages.staff.stores } },
  },
}
