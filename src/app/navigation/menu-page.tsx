import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ScreenHeader } from '@/shared/screen-header'
import { NavRow } from './nav-row'
import { SectionLinks } from './section-links'
import { menuSections } from './sections'

export function MenuPage() {
  const { brand } = useCurrentStaff()

  return (
    <div className="flex flex-col gap-5 pb-6">
      <ScreenHeader title={messages.nav.menu} />
      <ul aria-label={messages.menu.list} className="panel p-3">
        {menuSections(brand).map((section) => (
          <li key={section.id}>
            <NavRow
              to={section.to}
              icon={section.icon}
              name={section.name}
              about={section.about}
            />
            <SectionLinks section={section} />
          </li>
        ))}
      </ul>
    </div>
  )
}
