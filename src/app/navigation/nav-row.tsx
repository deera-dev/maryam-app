import { Link, type LinkProps } from '@tanstack/react-router'
import { cn } from '@/shared/cn'
import { DescribedText } from '@/shared/described-text'
import { Icon } from '@/shared/icons/icon'
import type { IconName } from '@/shared/icons/shapes'

export const navRowClasses =
  'flex min-h-12 items-center gap-3 press rounded-3xl px-3 font-semibold outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-[current=page]:bg-wash aria-[current=page]:font-bold aria-[current=page]:text-primary'

const nameClasses = 'min-w-0 break-words font-bold text-lg leading-tight tracking-tight'

type NavRowProps = {
  to: LinkProps['to']
  icon: IconName
  name: string
  about: string
  isCurrent?: boolean
  size?: 'compact' | 'folded' | undefined
}

export function NavRow(props: NavRowProps) {
  const { to, icon, name, about, isCurrent = false, size } = props
  return (
    <Link
      to={to}
      aria-description={about}
      activeOptions={{ exact: true }}
      className={cn(
        navRowClasses,
        size ? 'py-1.5' : 'py-2.5',
        size === 'folded' && 'justify-center px-0',
      )}
      {...(isCurrent ? { 'aria-current': 'page' } : {})}
    >
      <span className="satin flex size-11 shrink-0 items-center justify-center self-start rounded-2xl bg-tile tile-lift">
        <Icon name={icon} filled className="size-6.5 text-satin-icon" />
      </span>
      {size ? (
        <span className={size === 'folded' ? 'sr-only' : nameClasses}>{name}</span>
      ) : (
        <DescribedText name={name} about={about} />
      )}
    </Link>
  )
}
