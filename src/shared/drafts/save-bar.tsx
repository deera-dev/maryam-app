import type { ReactNode } from 'react'
import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

export const stickyClasses =
  'sticky bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-20 lg:bottom-6 [@media(max-height:32rem)]:static'

export const barClasses =
  'satin flex min-h-24 items-center justify-between gap-3 rounded-[2.5rem] bg-satin py-3 pr-3.5 pl-6 shadow-raised'

type SaveBarProps = { total: ReactNode; pending: boolean; label?: string }

export function SaveBar({ total, pending, label = messages.form.save }: SaveBarProps) {
  if (!total) {
    return (
      <Button
        type="submit"
        pending={pending}
        className={cn(stickyClasses, 'disabled:opacity-100 disabled:saturate-50')}
      >
        {label}
      </Button>
    )
  }
  return (
    <div className={cn(stickyClasses, barClasses)}>
      <div role="status" className="flex min-w-0 flex-1 flex-col">
        {total}
      </div>
      <Button type="submit" variant="onSatin" pending={pending}>
        {label}
      </Button>
    </div>
  )
}
