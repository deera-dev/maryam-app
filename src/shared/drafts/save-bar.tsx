import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

const stickyClasses =
  'sticky bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-20 lg:bottom-6 [@media(max-height:32rem)]:static'

type SaveBarProps = { total: ReactNode; pending: boolean }

export function SaveBar({ total, pending }: SaveBarProps) {
  if (!total) {
    return (
      <Button type="submit" pending={pending} className={stickyClasses}>
        {messages.form.save}
      </Button>
    )
  }
  return (
    <div
      className={`${stickyClasses} satin flex min-h-24 items-center justify-between gap-3 rounded-[2.5rem] bg-satin py-3 pr-3.5 pl-6 shadow-raised`}
    >
      <div role="status" className="flex min-w-0 flex-1 flex-col">
        {total}
      </div>
      <Button type="submit" variant="onSatin" pending={pending}>
        {messages.form.save}
      </Button>
    </div>
  )
}
