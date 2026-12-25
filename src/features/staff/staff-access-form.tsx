import { type FormEvent, useState } from 'react'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { FormError } from '@/shared/ui/form-error'
import { type StaffAccess, type StaffDetail, saveStaffAccess } from './staff-requests'
import { toOptions } from './staff-status'
import { announce, useStaffChange } from './use-staff-change'

type StaffAccessFormProps = {
  staff: StaffDetail
  stores: { value: string; label: string }[]
}

function readOnlyReason({ status, can_change_access }: StaffDetail) {
  if (status === 'closed') return messages.staff.closedHint
  if (can_change_access) return null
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
  const save = useStaffChange<StaffAccess>({
    change: (client, next) => saveStaffAccess(client, brand.id, staff, next),
    onDone: (): void =>
      staff.status === 'pending'
        ? announce(messages.staff.approved)
        : announce(messages.staff.saved, {
            label: messages.staff.undo,
            onUndo: (): void => save.mutate(saved),
          }),
  })
  const reason = readOnlyReason(staff)
  const disabled = reason !== null

  function choose<Part extends keyof StaffAccess>(part: Part) {
    return (values: string[]) =>
      setAccess((current) => ({ ...current, [part]: values as StaffAccess[Part] }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate(access)
  }

  return (
    <form onSubmit={submit} className="flex max-w-xl flex-col gap-6">
      {reason ? <p>{reason}</p> : null}
      <ChoiceChips
        label={messages.staff.roles}
        options={toOptions(messages.role)}
        chosen={access.roles}
        onChange={choose('roles')}
        disabled={disabled}
        hint={staff.is_owner ? messages.staff.ownerHint : undefined}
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
      {staff.is_owner ? null : (
        <ChoiceChips
          label={messages.staff.permissions}
          options={toOptions(messages.permission)}
          chosen={access.permissions}
          onChange={choose('permissions')}
          disabled={disabled || !staff.can_give_permissions}
          hint={staff.can_give_permissions ? undefined : messages.staff.permissionsHint}
        />
      )}
      <FormError error={save.error} />
      {disabled ? null : (
        <Button type="submit" pending={save.isPending}>
          {staff.status === 'pending' ? messages.staff.approve : messages.staff.save}
        </Button>
      )}
    </form>
  )
}
