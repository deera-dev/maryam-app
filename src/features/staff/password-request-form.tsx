import { z } from 'zod'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { useRulesForm } from '@/shared/use-rules-form'
import {
  approvePasswordRequest,
  type PasswordRequest,
  rejectPasswordRequest,
} from './password-request-list'
import { staffName } from './staff-status'
import { useStaffChange } from './use-staff-change'

const text = messages.passwordRequest
const rules = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{4}$/, text.checkCode),
})

type PasswordRequestFormProps = {
  request: PasswordRequest
  onApproved: (approvedId: string) => void
  onRejected: () => void
  onRefused: (error: unknown) => void
}

export function PasswordRequestForm(props: PasswordRequestFormProps) {
  const { request, onApproved, onRejected, onRefused } = props
  const form = useRulesForm(rules, { code: '' })
  const approve = useStaffChange<string, string>({
    change: (client, code) => approvePasswordRequest(client, request.id, code),
    onDone: onApproved,
    onRefused,
  })
  const reject = useStaffChange({
    change: (client) => rejectPasswordRequest(client, request.id),
    onDone: onRejected,
    onRefused,
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={form.handleSubmit(({ code }) => approve.mutate(code))}
    >
      <p className="break-words">{text.ask.replace('{name}', staffName(request))}</p>
      <FormField
        label={text.code}
        hint={text.codeHint}
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        error={form.formState.errors.code?.message}
        {...form.register('code')}
      />
      <p className="text-muted-foreground">{text.after}</p>
      <FormError error={approve.error ?? reject.error} />
      <Button type="submit" pending={approve.isPending} disabled={reject.isPending}>
        {text.approve}
      </Button>
      <Button
        variant="outline"
        className="text-destructive"
        pending={reject.isPending}
        disabled={approve.isPending}
        onClick={() => reject.mutate()}
      >
        {text.reject}
      </Button>
    </form>
  )
}
