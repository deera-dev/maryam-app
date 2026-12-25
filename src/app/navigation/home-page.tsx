import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ScreenHeader } from '@/shared/screen-header'
import { useStayHome } from '../use-stay-home'
import { TaskTile } from './task-tile'
import { homeTasks } from './tasks'
import { WaitingWork } from './waiting-work'

export function HomePage() {
  useStayHome()
  const { brand } = useCurrentStaff()

  return (
    <div className="flex flex-col gap-6 pb-6">
      <ScreenHeader title={messages.home.title} overlap="tiles" />
      <nav
        aria-label={messages.home.tasks}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4"
      >
        {homeTasks(brand).map((task) => (
          <TaskTile key={task} task={task} />
        ))}
      </nav>
      <WaitingWork />
    </div>
  )
}
