import { messages } from '@/shared/messages'
import { TaskLink } from './task-link'
import { type GroupId, type TaskId, taskIcons } from './tasks'

type TaskListProps = { groups: { group: GroupId; tasks: TaskId[] }[] }

export function TaskList({ groups }: TaskListProps) {
  return groups.map(({ group, tasks }) => (
    <section key={group} aria-label={messages.taskGroup[group]}>
      <h2 className="px-3 py-1 font-semibold text-muted-foreground">
        {messages.taskGroup[group]}
      </h2>
      <ul>
        {tasks.map((task) => {
          const Icon = taskIcons[task]
          return (
            <li key={task}>
              <TaskLink
                task={task}
                className="flex min-h-12 items-center gap-3 rounded-control px-3 font-semibold outline-none hover:bg-field focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-[current=page]:bg-field aria-[current=page]:text-primary"
              >
                <Icon aria-hidden className="size-5 shrink-0 text-primary" />
                {messages.task[task]}
              </TaskLink>
            </li>
          )
        })}
      </ul>
    </section>
  ))
}
