import { ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { messages } from '@/shared/messages'
import { Sheet } from '@/shared/ui/sheet'
import { rowClasses } from './choice-row'
import { PasswordForm } from './password-form'

export function ChangePassword() {
  return (
    <Sheet
      name="own-password"
      title={messages.ownPassword.title}
      trigger={
        <button type="button" className={rowClasses}>
          <span className="font-semibold">{messages.ownPassword.title}</span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </button>
      }
    >
      {(close) => (
        <div className="flex flex-col gap-5">
          <p>{messages.ownPassword.body}</p>
          <PasswordForm
            onSaved={() => {
              toast(messages.ownPassword.saved)
              close()
            }}
          />
        </div>
      )}
    </Sheet>
  )
}
