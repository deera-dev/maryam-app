import { ArrowRight } from 'lucide-react'
import { Icon } from '@/shared/icons/icon'
import { messages } from '@/shared/messages'
import { taskIcons } from './task-icons'
import { TaskLink } from './task-link'
import type { TaskId } from './tasks'

export function MainTask({ task }: { task: TaskId }) {
  return (
    <TaskLink
      task={task}
      className="press mt-4 flex min-h-26 w-full max-w-xl items-center gap-4 rounded-[2rem] bg-main py-4 pr-4 pl-6 text-on-main shadow-raised outline-none focus-visible:ring-[3px] focus-visible:ring-on-satin/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Icon name={taskIcons[task]} filled className="size-12 [--icon-mark:var(--main)]" />
      <span className="title min-w-0 flex-1 break-words text-2xl">
        {messages.task[task]}
      </span>
      <span className="flex size-13 shrink-0 items-center justify-center rounded-full bg-main-mark text-on-main-mark">
        <ArrowRight aria-hidden className="size-6" />
      </span>
    </TaskLink>
  )
}

export function TaskTile({ task }: { task: TaskId }) {
  return (
    <TaskLink
      task={task}
      className="satin press flex min-h-31 min-w-0 flex-col justify-between gap-3 rounded-[1.875rem] bg-tile tile-lift p-4.5 font-bold text-lg leading-tight tracking-tight shadow-card outline-none focus-visible:ring-[3px] focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background nth-[4n+1]:bg-tile-deep nth-[4n]:bg-tile-deep nth-[3n+1]:bg-position-[-38rem_-3rem] nth-[3n+2]:bg-position-[-5rem_-26rem] nth-[3n]:bg-position-[-31rem_-19rem] max-sm:last:odd:col-span-2 max-sm:last:odd:min-h-19 max-sm:last:odd:flex-row max-sm:last:odd:items-center max-sm:last:odd:justify-start lg:min-h-38"
    >
      <Icon
        name={taskIcons[task]}
        filled
        className="size-11 text-satin-icon lg:size-13"
      />
      <span className="min-w-0 break-words">{messages.task[task]}</span>
    </TaskLink>
  )
}
