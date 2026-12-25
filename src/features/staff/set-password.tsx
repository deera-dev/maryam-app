import { z } from 'zod'
import { newPasswordRule } from '@/shared/credential-rules'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { useRulesForm } from '@/shared/use-rules-form'
import { type StaffDetail, setStaffPassword } from './staff-requests'
import { staffName } from './staff-status'
import { announce, useStaffChange } from './use-staff-change'

const rules = z.object({ password: newPasswordRule })

export function SetPassword({ staff }: { staff: StaffDetail }) {
  const { brand } = useCurrentStaff()
  if (!brand.is_owner || staff.is_owner || staff.status === 'closed') return null

  return (
    <Sheet
      name="set-password"
      title={messages.staff.setPassword}
      trigger={<Button variant="outline">{messages.staff.setPassword}</Button>}
    >
      {(close) => (
        <PasswordForm
          staff={staff}
          onSaved={() => {
            close()
            announce(messages.staff.passwordSet)
          }}
        />
      )}
    </Sheet>
  )
}

function PasswordForm({ staff, onSaved }: { staff: StaffDetail; onSaved: () => void }) {
  const form = useRulesForm(rules, { password: '' })
  const save = useStaffChange<string>({
    change: (client, password) => setStaffPassword(client, staff.id, password),
    onDone: onSaved,
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={form.handleSubmit(({ password }) => save.mutate(password))}
    >
      <p className="break-words">
        {messages.staff.setPasswordBody.replace('{name}', staffName(staff))}
      </p>
      <FormField
        label={messages.staff.newPassword}
        hint={messages.field.passwordHint}
        type="password"
        autoComplete="new-password"
        error={form.formState.errors.password?.message}
        {...form.register('password')}
      />
      <FormError error={save.error} />
      <Button type="submit" pending={save.isPending}>
        {messages.staff.save}
      </Button>
    </form>
  )
}
