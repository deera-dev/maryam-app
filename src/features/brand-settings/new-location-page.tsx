import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { useCurrentStaff } from '@/shared/current-staff'
import { OtherDrafts } from '@/shared/drafts/other-drafts'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { LocationForm } from './location-form'
import { BackLink, ManagerOnly } from './manager-only'
import { rowClasses, SettingsRow } from './settings-row'

const texts = messages.location

export function NewLocationPage() {
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const { draft }: { draft?: string } = useSearch({ strict: false })

  return (
    <ManagerOnly title={texts.add}>
      <BackLink to="/settings/locations">{texts.title}</BackLink>
      <ScreenMessage title={texts.add}>
        <LocationForm
          locationId={null}
          draftId={draft}
          onSaved={() => navigate({ to: '/settings/locations', replace: true })}
        />
        <OtherDrafts brandId={brand.id} formName="location">
          {(id, text) => (
            <Link
              to="/settings/locations/new"
              search={{ draft: id }}
              className={rowClasses}
            >
              <SettingsRow name={text} />
            </Link>
          )}
        </OtherDrafts>
      </ScreenMessage>
    </ManagerOnly>
  )
}
