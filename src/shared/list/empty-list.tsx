import type { ReactNode } from 'react'
import { Icon } from '@/shared/icons/icon'
import type { IconName } from '@/shared/icons/shapes'

type EmptyListProps = { icon?: IconName | undefined; children: ReactNode }

export function EmptyList({ icon = 'label', children }: EmptyListProps) {
  return (
    <div className="panel w-full max-w-xl overflow-hidden text-center">
      <div className="satin-soft flex h-28 items-center justify-center">
        <Icon name={icon} filled className="size-16" />
      </div>
      <div className="p-5 font-display text-2xl">{children}</div>
    </div>
  )
}
