import { type FormEvent, useState } from 'react'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { AccessFields } from './access-fields'
import { type StaffAccess, type StaffDetail, saveStaffAccess } from './staff-requests'
import { announce, useStaffChange } from './use-staff-change'

type StaffAccessFormProps = {
  staff: StaffDetail
  stores: { value: string; label: string }[]
}

const ownerRoles = ['admin', 'finance'] as const

function readOnlyReason({ status, is_developer, can_change_access }: StaffDetail) {
  if (status === 'closed') return messages.staff.closedHint
  if (can_change_access) return null
  if (is_developer) return messages.staff.developerAccess
  return status === 'pending' ? messages.staff.ownerApproves : messages.staff.ownAccess
}

export function StaffAccessForm({ staff, stores }: StaffAccessFormProps) {
  const { brand } = useCurrentStaff()
  const saved: StaffAccess = {
    roles: staff.roles,
    location_ids: staff.location_ids,
    permissions: staff.permissions,
  }
  const [access, setAccess] = useState(saved)
  const lockedRoles = brand.is_owner
    ? []
    : ownerRoles.filter((role) => !saved.roles.includes(role))
  const save = useStaffChange<StaffAccess>({
    change: (client, next) => saveStaffAccess(client, brand.id, staff, next),
    onDone: (_, next): void => {
      if (staff.status === 'pending') {
        announce(messages.staff.approved)
        return
      }
      const canUndo =
        brand.is_owner ||
        !ownerRoles.some(
          (role) => saved.roles.includes(role) && !next.roles.includes(role),
        )
      announce(
        messages.staff.saved,
        canUndo
          ? { label: messages.staff.undo, onUndo: (): void => save.mutate(saved) }
          : undefined,
      )
    },
  })
  const reason = readOnlyReason(staff)
  const disabled = reason !== null

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate(access)
  }

  return (
    <form onSubmit={submit} className="flex max-w-xl flex-col gap-6">
      {reason ? <p>{reason}</p> : null}
      <AccessFields
        access={access}
        onChange={setAccess}
        stores={stores}
        disabled={disabled}
        isOwner={staff.is_owner}
        lockedRoles={lockedRoles}
        canGivePermissions={staff.can_give_permissions}
      />
      <FormError error={save.error} />
      {disabled ? null : (
        <Button type="submit" pending={save.isPending}>
          {staff.status === 'pending' ? messages.staff.approve : messages.staff.save}
        </Button>
      )}
    </form>
  )
}
