import type { ReactNode } from 'react'
import { z } from 'zod'
import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { useRulesForm } from '@/shared/use-rules-form'
import {
  approvePasswordRequest,
  type PasswordRequest,
  rejectPasswordRequest,
} from './password-request-list'
import { staffName } from './staff-status'
import { announce, useStaffChange } from './use-staff-change'

const text = messages.passwordRequest
const rules = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{4}$/, text.checkCode),
})

type AnswerPasswordRequestProps = { request: PasswordRequest; children: ReactNode }

export function AnswerPasswordRequest({ request, children }: AnswerPasswordRequestProps) {
  const takeBack = useStaffChange<string>({
    change: rejectPasswordRequest,
    onDone: () => announce(text.rejected),
  })

  return (
    <Sheet
      name={`password-request-${request.id}`}
      title={text.sheetTitle}
      trigger={
        <button type="button" className={cn(rowClasses, 'w-[calc(100%+2rem)] text-left')}>
          {children}
        </button>
      }
    >
      {(close) => (
        <AnswerForm
          request={request}
          onApproved={(approvedId) => {
            close()
            announce(text.approved, {
              label: text.undo,
              onUndo: () => takeBack.mutate(approvedId),
            })
          }}
          onRejected={() => {
            close()
            announce(text.rejected)
          }}
        />
      )}
    </Sheet>
  )
}

type AnswerFormProps = {
  request: PasswordRequest
  onApproved: (approvedId: string) => void
  onRejected: () => void
}

function AnswerForm({ request, onApproved, onRejected }: AnswerFormProps) {
  const form = useRulesForm(rules, { code: '' })
  const approve = useStaffChange<string, string>({
    change: (client, code) => approvePasswordRequest(client, request.id, code),
    onDone: onApproved,
  })
  const reject = useStaffChange({
    change: (client) => rejectPasswordRequest(client, request.id),
    onDone: onRejected,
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
