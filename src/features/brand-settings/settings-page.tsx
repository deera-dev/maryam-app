import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { DescribedText } from '@/shared/described-text'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { type PageLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { useIsDeveloper } from './use-is-developer'

const { about } = messages.settings

type SettingsPlace = PageLink & { name: string; about: string }

const pages: SettingsPlace[] = [
  { to: '/settings/brand', name: messages.brandSettings.title, about: about.brand },
  {
    to: '/settings/locations',
    name: messages.settings.locations,
    about: about.locations,
  },
  { to: '/settings/sizes', name: messages.settings.sizes, about: about.sizes },
  {
    to: '/settings/cash-accounts',
    name: messages.cashAccount.title,
    about: about.cashAccounts,
  },
  { to: '/settings/cutters', name: messages.cutter.title, about: about.cutters },
  { to: '/settings/wage-rates', name: messages.wageRate.title, about: about.wageRates },
  { to: '/settings/workshops', name: messages.workshop.title, about: about.workshops },
  {
    to: '/settings/reject-reasons',
    name: messages.rejectReason.title,
    about: about.rejectReasons,
  },
  {
    to: '/settings/names/$list',
    params: { list: 'fabric_types' },
    name: messages.fabricType.title,
    about: about.fabricTypes,
  },
  {
    to: '/settings/names/$list',
    params: { list: 'colors' },
    name: messages.color.title,
    about: about.colors,
  },
  {
    to: '/settings/names/$list',
    params: { list: 'supply_types' },
    name: messages.supplyType.title,
    about: about.supplyTypes,
  },
]

const doublecoPlace: SettingsPlace = {
  to: '/settings/doubleco',
  name: messages.doubleco.title,
  about: about.doubleco,
}

export function SettingsPage() {
  const isDeveloper = useIsDeveloper()
  const places = isDeveloper ? [...pages, doublecoPlace] : pages

  return (
    <RoleOnly title={messages.settings.title}>
      <section className="flex flex-col gap-6 pb-6">
        <ScreenHeader title={messages.settings.title} />
        <ul className="panel max-w-xl overflow-hidden px-4">
          {places.map(({ name, about: detail, ...page }) => (
            <li key={name} className="border-b last:border-b-0">
              <Link {...page} aria-description={detail} className={rowClasses}>
                <DescribedText name={name} about={detail} />
                <ChevronRight
                  aria-hidden
                  className="size-5 shrink-0 text-muted-foreground"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </RoleOnly>
  )
}
