import { cn } from '@/shared/cn'
import { Icon } from '@/shared/icons/icon'
import type { IconName } from '@/shared/icons/shapes'
import { messages } from '@/shared/messages'

type NavItem = {
  to: '/' | '/search' | '/menu' | '/account'
  label: string
  icon: IconName
}

export const home: NavItem = { to: '/', label: messages.nav.home, icon: 'home' }
export const search: NavItem = {
  to: '/search',
  label: messages.nav.search,
  icon: 'search',
}
export const menu: NavItem = { to: '/menu', label: messages.nav.menu, icon: 'menu' }
export const account: NavItem = {
  to: '/account',
  label: messages.nav.account,
  icon: 'account',
}

export function NavIcon({ name, className }: { name: IconName; className: string }) {
  return (
    <>
      <Icon name={name} className={cn(className, 'group-aria-[current=page]:hidden')} />
      <Icon
        name={name}
        filled
        className={cn(className, 'hidden group-aria-[current=page]:block')}
      />
    </>
  )
}
