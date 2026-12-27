import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { seesCosts, useCurrentStaff } from '@/shared/current-staff'
import { DescribedText } from '@/shared/described-text'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { doublecoPlace, ownerPlaces, settingsPlaces } from './settings-places'
import { useIsDeveloper } from './use-is-developer'

export function SettingsPage() {
  const isDeveloper = useIsDeveloper()
  const { brand } = useCurrentStaff()
  const opened = settingsPlaces.filter(
    ({ id }) =>
      (brand.is_owner || !ownerPlaces.has(id)) &&
      (id !== 'standardCosts' || seesCosts(brand)),
  )
  const places = isDeveloper ? [...opened, doublecoPlace] : opened

  return (
    <RoleOnly title={messages.settings.title}>
      <section className="flex flex-col gap-6 pb-6">
        <ScreenHeader title={messages.settings.title} />
        <ul className="panel max-w-xl overflow-hidden px-4">
          {places.map(({ id, name, about: detail, ...page }) => (
            <li key={id} className="border-b last:border-b-0">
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
