import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { useStayHome } from '../use-stay-home'
import { TaskTile } from './task-tile'
import { homeTasks } from './tasks'
import { WaitingWork } from './waiting-work'

export function HomePage() {
  useStayHome()
  const { brand } = useCurrentStaff()

  return (
    <div className="flex flex-col gap-6 py-6">
      <h1 className="font-extrabold text-2xl">{messages.home.title}</h1>
      <nav
        aria-label={messages.home.tasks}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3"
      >
        {homeTasks(brand).map((task, index) => (
          <TaskTile key={task} task={task} tint={index} />
        ))}
      </nav>
      <WaitingWork />
    </div>
  )
}
