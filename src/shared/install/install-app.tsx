import { EllipsisVertical, Share } from 'lucide-react'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { Sheet } from '@/shared/ui/sheet'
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
        <ol className="flex flex-col gap-4 pb-2">
          {texts.steps[way].map((step, index) => (
            <li key={step} className="flex items-center gap-4">
              <span
                aria-hidden
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-wash font-bold text-lg text-primary"
              >
                {index === 0 ? <FirstIcon className="size-6" /> : index + 1}
              </span>
              <span className="min-w-0">{step}</span>
            </li>
          ))}
        </ol>
      )}
    </Sheet>
  )
}
