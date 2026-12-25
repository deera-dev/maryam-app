import { useState } from 'react'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { closeStaff, reopenStaff, type StaffDetail } from './staff-requests'
import { staffName } from './staff-status'
import { announce, useStaffChange } from './use-staff-change'

export function ChangeStaffStatus({ staff }: { staff: StaffDetail }) {
  const { brand } = useCurrentStaff()
  const reopen = useStaffChange({
    change: (client) => reopenStaff(client, staff.id),
    onDone: () => announce(messages.staff.reopened),
  })

  if (!staff.can_change_status) return null
  if (staff.status === 'closed') {
    return brand.is_owner ? (
      <div className="flex flex-col items-start gap-3">
        <FormError error={reopen.error} />
        <Button pending={reopen.isPending} onClick={() => reopen.mutate()}>
          {messages.staff.reopen}
        </Button>
      </div>
    ) : null
  }

  const isNew = staff.status === 'pending'
  const text = isNew ? messages.staff.refuseBody : messages.staff.closeBody
  return (
    <Sheet
      name="close-staff"
      title={isNew ? messages.staff.refuseTitle : messages.staff.close}
      trigger={
        <Button variant="outline" className="self-start text-destructive">
          {isNew ? messages.staff.refuse : messages.staff.close}
        </Button>
      }
    >
      {(close) => (
        <CloseForm
          staff={staff}
          text={text.replace('{name}', staffName(staff))}
          button={isNew ? messages.staff.refuse : messages.staff.close}
          onClosed={() => {
            close()
            announce(
              messages.staff.closed,
              brand.is_owner
                ? { label: messages.staff.undo, onUndo: () => reopen.mutate() }
                : undefined,
            )
          }}
        />
      )}
    </Sheet>
  )
}

type CloseFormProps = {
  staff: StaffDetail
  text: string
  button: string
  onClosed: () => void
}

function CloseForm({ staff, text, button, onClosed }: CloseFormProps) {
  const [reason, setReason] = useState('')
  const close = useStaffChange({
    change: (client) => closeStaff(client, staff.id, reason),
    onDone: onClosed,
  })

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        close.mutate()
      }}
    >
      <p className="break-words">{text}</p>
      <FormField
        label={messages.staff.reason}
        autoComplete="off"
        maxLength={500}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <FormError error={close.error} />
      <Button type="submit" variant="destructive" pending={close.isPending}>
        {button}
      </Button>
    </form>
  )
}
