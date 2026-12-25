import { cn } from '@/shared/cn'
import { Icon } from '@/shared/icons/icon'
import { messages } from '@/shared/messages'
import { navRowClasses } from './nav-row'
import { TaskLink } from './task-link'
import { clothClasses, taskLooks } from './task-looks'
import type { GroupId, TaskId } from './tasks'

type TaskListProps = { groups: { group: GroupId; tasks: TaskId[] }[] }

export function TaskList({ groups }: TaskListProps) {
  return groups.map(({ group, tasks }) => (
    <section key={group} aria-label={messages.taskGroup[group]}>
      <h2 className="px-3 pt-3 pb-1 font-semibold text-muted-foreground">
        {messages.taskGroup[group]}
      </h2>
      <ul>
        {tasks.map((task) => {
          const { icon, cloth } = taskLooks[task]
          return (
            <li key={task}>
              <TaskLink task={task} className={navRowClasses}>
                <span
                  className={cn(
                    clothClasses[cloth],
                    'flex size-9 shrink-0 items-center justify-center rounded-lg',
                  )}
                >
                  <Icon name={icon} filled className="size-6 text-thread" />
                </span>
                {messages.task[task]}
              </TaskLink>
            </li>
          )
        })}
      </ul>
    </section>
  ))
}
