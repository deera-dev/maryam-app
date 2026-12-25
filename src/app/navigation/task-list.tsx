import { Icon } from '@/shared/icons/icon'
import { messages } from '@/shared/messages'
import { navRowClasses } from './nav-row'
import { taskIcons } from './task-icons'
import { TaskLink } from './task-link'
import type { GroupId, TaskId } from './tasks'

type TaskListProps = { groups: { group: GroupId; tasks: TaskId[] }[] }

export function TaskList({ groups }: TaskListProps) {
  return groups.map(({ group, tasks }) => (
    <section key={group} aria-label={messages.taskGroup[group]}>
      <h2 className="px-3 pt-3 pb-1 font-semibold text-muted-foreground">
        {messages.taskGroup[group]}
      </h2>
      <ul>
        {tasks.map((task) => (
          <li key={task}>
            <TaskLink task={task} className={navRowClasses}>
              <span className="satin flex size-10 shrink-0 items-center justify-center rounded-[0.875rem] bg-tile tile-lift">
                <Icon name={taskIcons[task]} filled className="size-6 text-satin-icon" />
              </span>
              {messages.task[task]}
            </TaskLink>
          </li>
        ))}
      </ul>
    </section>
  ))
}
