import { EllipsisVertical, Share } from 'lucide-react'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { Sheet } from '@/shared/ui/sheet'
import { StepList } from '@/shared/ui/step-list'
import { askToInstall, useInstallWay } from './install-way'

const texts = messages.install
const stepIcons = { iphone: Share, android: EllipsisVertical }

type InstallAppProps = { className: string; children: ReactNode }

export function InstallApp({ className, children }: InstallAppProps) {
  const way = useInstallWay()
  if (way === 'none') return null
  if (way === 'prompt') {
    return (
      <button type="button" className={className} onClick={askToInstall}>
        {children}
      </button>
    )
  }

  const FirstIcon = stepIcons[way]
  return (
    <Sheet
      name="install"
      title={texts.title}
      trigger={
        <button type="button" className={className}>
          {children}
        </button>
      }
    >
      {() => (
        <StepList steps={texts.steps[way]} firstIcon={<FirstIcon className="size-6" />} />
      )}
    </Sheet>
  )
}
