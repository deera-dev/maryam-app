import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'
import { TaskLink } from './task-link'
import { type TaskId, taskIcons } from './tasks'

const tints = [
  'bg-tile-1',
  'bg-tile-2',
  'bg-tile-3',
  'bg-tile-4',
  'bg-tile-5',
  'bg-tile-6',
]

type TaskTileProps = { task: TaskId; tint: number }

export function TaskTile({ task, tint }: TaskTileProps) {
  const Icon = taskIcons[task]
  return (
    <TaskLink
      task={task}
      className={cn(
        'flex min-h-27 flex-col justify-between gap-3 rounded-card p-3.5 font-bold text-lg leading-tight outline-none transition-transform focus-visible:ring-[3px] focus-visible:ring-primary/50 active:scale-[0.98] motion-reduce:transition-none',
        tints[tint % tints.length],
      )}
    >
      <Icon aria-hidden className="size-8 text-primary" strokeWidth={1.75} />
      {messages.task[task]}
    </TaskLink>
  )
}
