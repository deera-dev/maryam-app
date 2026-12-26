import { messages } from '@/shared/messages'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import type { StaffAccess } from './staff-requests'
import { toOptions } from './staff-status'

type AccessFieldsProps = {
  access: StaffAccess
  onChange: (access: StaffAccess) => void
  stores: { value: string; label: string }[]
  disabled?: boolean
  isOwner?: boolean
  lockedRoles?: readonly string[]
  canGivePermissions: boolean
}

export function AccessFields({
  access,
  onChange,
  stores,
  disabled = false,
  isOwner = false,
  lockedRoles = [],
  canGivePermissions,
}: AccessFieldsProps) {
  function choose<Part extends keyof StaffAccess>(part: Part) {
    return (values: string[]) =>
      onChange({ ...access, [part]: values as StaffAccess[Part] })
  }

  const lockedHint =
    lockedRoles.length > 0 && !disabled ? messages.staff.rolesHint : undefined
  const rolesHint = isOwner ? messages.staff.ownerHint : lockedHint

  return (
    <>
      <ChoiceChips
        label={messages.staff.roles}
        options={toOptions(messages.role).map((role) => ({
          ...role,
          disabled: lockedRoles.includes(role.value),
        }))}
        chosen={access.roles}
        onChange={choose('roles')}
        disabled={disabled}
        hint={rolesHint}
      />
      {stores.length > 0 ? (
        <ChoiceChips
          label={messages.staff.stores}
          options={stores}
          chosen={access.location_ids}
          onChange={choose('location_ids')}
          disabled={disabled}
        />
      ) : null}
      {isOwner ? null : (
        <ChoiceChips
          label={messages.staff.permissions}
          options={toOptions(messages.permission)}
          chosen={access.permissions}
          onChange={choose('permissions')}
          disabled={disabled || !canGivePermissions}
          hint={canGivePermissions ? undefined : messages.staff.permissionsHint}
        />
      )}
    </>
  )
}
