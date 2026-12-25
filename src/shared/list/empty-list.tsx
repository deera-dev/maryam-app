import type { ReactNode } from 'react'
import { Icon } from '@/shared/icons/icon'
import type { IconName } from '@/shared/icons/shapes'

type EmptyListProps = { icon?: IconName | undefined; children: ReactNode }

export function EmptyList({ icon = 'label', children }: EmptyListProps) {
  return (
    <div className="panel w-full max-w-xl overflow-hidden text-center">
      <div className="satin flex h-36 bg-satin items-center justify-center">
        <Icon name={icon} filled className="size-18 text-satin-icon" />
      </div>
      <div className="p-5 title text-2xl">{children}</div>
    </div>
  )
}
