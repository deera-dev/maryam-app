import { cn } from '@/shared/cn'
import { Icon } from '@/shared/icons/icon'
import { messages } from '@/shared/messages'
import { TaskLink } from './task-link'
import { clothClasses, taskLooks } from './task-looks'
import type { TaskId } from './tasks'

export function TaskTile({ task }: { task: TaskId }) {
  const { icon, cloth } = taskLooks[task]
  return (
    <TaskLink
      task={task}
      className={cn(
        clothClasses[cloth],
        'flex min-h-30 flex-col justify-between gap-3 rounded-card border border-on-satin/15 p-4 font-semibold text-lg leading-tight shadow-raised outline-none transition-[scale,border-color] hover:border-on-satin/60 focus-visible:ring-[3px] focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] motion-reduce:transition-none lg:min-h-36',
      )}
    >
      <Icon name={icon} filled className="size-11 text-thread lg:size-13" />
      {messages.task[task]}
    </TaskLink>
  )
}
