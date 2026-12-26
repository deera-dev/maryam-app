import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ScreenHeader } from '@/shared/screen-header'
import { useStayHome } from '../use-stay-home'
import { KeyNumbers } from './key-numbers'
import { MainShortcut, ShortcutTile } from './shortcut-tile'
import { homeShortcuts } from './shortcuts'
import { WaitingWork } from './waiting-work'

export function HomePage() {
  useStayHome()
  const { brand, username } = useCurrentStaff()
  const [main, ...others] = homeShortcuts(brand)
  const name = username.charAt(0).toUpperCase() + username.slice(1)

  return (
    <div className="flex flex-col gap-3.5 pb-6">
      <nav aria-label={messages.home.tasks} className="contents">
        <ScreenHeader title={messages.home.greeting.replace('{name}', name)}>
          <p className="font-semibold text-lg">{messages.home.question}</p>
          {main ? <MainShortcut page={main} /> : null}
        </ScreenHeader>
        <KeyNumbers />
        <div className="fade-in slide-in-from-bottom-4 grid animate-in grid-cols-2 gap-3 duration-500 ease-spring motion-reduce:animate-none sm:grid-cols-3 lg:gap-4">
          {others.map((page) => (
            <ShortcutTile key={page} page={page} />
          ))}
        </div>
      </nav>
      <WaitingWork />
    </div>
  )
}
