import type { ReactNode } from 'react'
import { cn } from '@/shared/cn'
import { describeError, readErrorCode } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { Sheet } from '@/shared/ui/sheet'
import { PasswordRequestForm } from './password-request-form'
import { type PasswordRequest, rejectPasswordRequest } from './password-request-list'
import { staffName } from './staff-status'
import { announce, useStaffChange } from './use-staff-change'

const text = messages.passwordRequest
const alreadyAnswered = 'PW002'

type AnswerPasswordRequestProps = { request: PasswordRequest; children: ReactNode }

export function AnswerPasswordRequest({ request, children }: AnswerPasswordRequestProps) {
  const undo = useStaffChange<string>({
    change: rejectPasswordRequest,
    onDone: () => announce(text.takenBack),
    onRefused: (error) => announce(describeError(error)),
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
      {(close) => {
        const answer = {
          request,
          onRefused: (error: unknown) => {
            if (readErrorCode(error) !== alreadyAnswered) return
            close()
            announce(describeError(error))
          },
        }
        return request.status === 'approved' ? (
          <TakeBack
            {...answer}
            onDone={() => {
              close()
              announce(text.takenBack)
            }}
          />
        ) : (
          <PasswordRequestForm
            {...answer}
            onApproved={(approvedId) => {
              close()
              announce(text.approved, {
                label: text.undo,
                onUndo: () => undo.mutate(approvedId),
              })
            }}
            onRejected={() => {
              close()
              announce(text.rejected)
            }}
          />
        )
      }}
    </Sheet>
  )
}

type TakeBackProps = {
  request: PasswordRequest
  onDone: () => void
  onRefused: (error: unknown) => void
}

function TakeBack({ request, onDone, onRefused }: TakeBackProps) {
  const takeBack = useStaffChange({
    change: (client) => rejectPasswordRequest(client, request.id),
    onDone,
    onRefused,
  })

  return (
    <div className="flex flex-col gap-5">
      <p className="break-words">
        {text.takeBackBody.replace('{name}', staffName(request))}
      </p>
      <FormError error={takeBack.error} />
      <Button
        variant="destructive"
        pending={takeBack.isPending}
        onClick={() => takeBack.mutate()}
      >
        {text.takeBack}
      </Button>
    </div>
  )
}
