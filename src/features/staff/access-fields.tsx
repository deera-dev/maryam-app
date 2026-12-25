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
  canGivePermissions: boolean
}

export function AccessFields({
  access,
  onChange,
  stores,
  disabled = false,
  isOwner = false,
  canGivePermissions,
}: AccessFieldsProps) {
  function choose<Part extends keyof StaffAccess>(part: Part) {
    return (values: string[]) =>
      onChange({ ...access, [part]: values as StaffAccess[Part] })
  }

  return (
    <>
      <ChoiceChips
        label={messages.staff.roles}
        options={toOptions(messages.role)}
        chosen={access.roles}
        onChange={choose('roles')}
        disabled={disabled}
        hint={isOwner ? messages.staff.ownerHint : undefined}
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
