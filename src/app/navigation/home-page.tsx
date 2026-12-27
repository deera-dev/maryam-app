import { StageOverview } from '@/features/production/stage-overview'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ScreenHeader } from '@/shared/screen-header'
import { FirstGuide } from '../guide/first-guide'
import { useStayHome } from '../use-stay-home'
import { KeyNumbers } from './key-numbers'
import { MainShortcut, ShortcutTiles } from './shortcut-tile'
import { homeShortcuts } from './shortcuts'
import { WaitingDecisions, WaitingTeam, WaitingWork } from './waiting-work'

const texts = messages.home

export function HomePage() {
  useStayHome()
  const { brand, username } = useCurrentStaff()
  const name = username.charAt(0).toUpperCase() + username.slice(1)
  const title = texts.greeting.replace('{name}', name)
  return brand.is_owner ? <OwnerHome title={title} /> : <StaffHome title={title} />
}

function StaffHome({ title }: { title: string }) {
  const { brand } = useCurrentStaff()
  const [main, ...others] = homeShortcuts(brand)

  return (
    <div className="flex flex-col gap-3.5 pb-6">
      <ScreenHeader title={title}>
        <p className="font-semibold text-lg">{texts.question}</p>
        {main ? (
          <nav aria-label={texts.mainTask} className="contents">
            <MainShortcut page={main} />
          </nav>
        ) : null}
      </ScreenHeader>
      <FirstGuide />
      <WaitingWork />
      <ShortcutTiles pages={others} />
    </div>
  )
}

function OwnerHome({ title }: { title: string }) {
  const { brand } = useCurrentStaff()

  return (
    <div className="flex flex-col gap-3.5 pb-6">
      <ScreenHeader title={title}>
        <p className="font-semibold text-lg">{texts.ownerQuestion}</p>
      </ScreenHeader>
      <FirstGuide />
      <WaitingDecisions />
      <StageOverview />
      <KeyNumbers />
      <ShortcutTiles title={texts.often} pages={homeShortcuts(brand)} />
      <WaitingTeam />
    </div>
  )
}
